import express from 'express';
import path from 'path';
import { createServer as createViteServer } from 'vite';
import crypto from 'node:crypto';
import { config, assertProductionConfig } from './server/config.js';
import { dbManager } from './server/store/database.js';
import {
  CAMEROON_MARKETS,
  CAMEROON_CROPS,
  DISEASE_KNOWLEDGE_BASE,
  CAMEROON_WEATHER_DATA,
  CAMEROON_CHEMICAL_TREATMENTS,
  CAMEROON_AGRO_STORES,
} from './server/data/cameroonData.js';
import {
  diagnoseCropImage,
  askAIFarmAssistant,
  findCameroonChemicals,
  findNearestAgroStores,
  extractVoiceIntent,
} from './server/services/geminiService.js';
import type { User, MarketplaceListing, InquiryMessage, OrderStatus } from './src/types/index.js';

const app = express();
const PORT = config.port;
const AUTH_SECRET = config.authSecret;
const DEMO_ACCOUNT_IDS = new Set(['usr-farmer-tanyi', 'usr-buyer-grace']);

assertProductionConfig();
const requestBuckets = new Map<string, { count: number; resetAt: number }>();

type AuthenticatedRequest = express.Request & { user?: User };

function hashPassword(password: string, salt = crypto.randomBytes(16).toString('hex')): string {
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `scrypt:${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  if (!stored.startsWith('scrypt:')) return crypto.timingSafeEqual(Buffer.from(stored), Buffer.from(password));
  const [, salt, expected] = stored.split(':');
  const actual = crypto.scryptSync(password, salt, 64).toString('hex');
  return crypto.timingSafeEqual(Buffer.from(expected, 'hex'), Buffer.from(actual, 'hex'));
}

function issueToken(user: User): string {
  if (!AUTH_SECRET) throw new Error('AUTH_SECRET must be configured in production.');
  const payload = Buffer.from(JSON.stringify({ sub: user.id, exp: Date.now() + 1000 * 60 * 60 * 24 * 7 })).toString('base64url');
  const signature = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
  return `fg.${payload}.${signature}`;
}

function requireAuth(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
  try {
    const token = req.header('authorization')?.replace(/^Bearer\s+/i, '');
    const [prefix, payload, signature] = token?.split('.') || [];
    if (prefix !== 'fg' || !payload || !signature || !AUTH_SECRET) throw new Error('Invalid token');
    const expected = crypto.createHmac('sha256', AUTH_SECRET).update(payload).digest('base64url');
    if (!crypto.timingSafeEqual(Buffer.from(signature), Buffer.from(expected))) throw new Error('Invalid signature');
    const claims = JSON.parse(Buffer.from(payload, 'base64url').toString()) as { sub: string; exp: number };
    if (!claims.sub || claims.exp < Date.now()) throw new Error('Expired token');
    const user = dbManager.getUserById(claims.sub);
    if (!user) throw new Error('Unknown user');
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: 'Authentication required. Please sign in again.' });
  }
}

function requireFarmer(req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) {
  if (req.user?.role !== 'farmer') return res.status(403).json({ error: 'This feature is available to farmers only.' });
  next();
}

function positiveNumber(value: unknown): number | null {
  const number = Number(value);
  return Number.isFinite(number) && number > 0 ? number : null;
}

function rateLimit(limit: number, windowMs = 15 * 60 * 1000) {
  return (req: AuthenticatedRequest, res: express.Response, next: express.NextFunction) => {
    // Use the source address as well as the route so attackers cannot evade the
    // quota simply by registering many accounts.
    const key = `${req.ip}:${req.path}`;
    const now = Date.now();
    const bucket = requestBuckets.get(key);
    if (!bucket || bucket.resetAt <= now) {
      requestBuckets.set(key, { count: 1, resetAt: now + windowMs });
      return next();
    }
    if (bucket.count >= limit) {
      res.setHeader('Retry-After', String(Math.ceil((bucket.resetAt - now) / 1000)));
      return res.status(429).json({ error: 'Too many requests. Please try again shortly.' });
    }
    bucket.count += 1;
    next();
  };
}

// Body parser middleware with large payload limit for base64 leaf photos
app.use(express.json({ limit: '20mb' }));
app.use(express.urlencoded({ extended: true, limit: '20mb' }));

// ----------------------------------------------------
// REST API ROUTES
// ----------------------------------------------------

// 1. Health check
app.get('/api/health', (req, res) => {
  res.json({
    status: 'online',
    platform: 'FarmGuard Cameroon Farmers Marketplace & Crop Doctor',
    version: '2.0.0',
    timestamp: new Date().toISOString(),
  });
});

// 2. User & Profiles & Authentication
app.get('/api/users', requireAuth, (req: AuthenticatedRequest, res) => {
  // This endpoint is retained for the current client, but never exposes other users' contact details.
  res.json({ users: [req.user] });
});

app.get('/api/users/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.params.id !== req.user!.id) return res.status(403).json({ error: 'You can only access your own profile.' });
  const user = dbManager.getUserById(req.params.id);
  if (!user) return res.status(404).json({ error: 'User not found' });
  res.json({ user });
});

app.post('/api/auth/register', rateLimit(10), (req, res) => {
  const {
    fullName,
    phoneNumber,
    email,
    password,
    location,
    region,
    role,
    farmerType,
    businessName,
    preferredLanguage,
  } = req.body;

  if (!fullName || (!phoneNumber && !email)) {
    return res.status(400).json({ error: 'Full name and phone number (or email) are required.' });
  }

  if (!password || password.trim().length < 6) {
    return res.status(400).json({ error: 'Password must be at least 6 characters long.' });
  }

  const cleanPhone = phoneNumber ? phoneNumber.trim() : '';
  const cleanEmail = email ? email.trim().toLowerCase() : '';

  // Check if account already exists
  const existing = (cleanPhone && dbManager.findRawUserByPhoneOrEmail(cleanPhone)) ||
    (cleanEmail && dbManager.findRawUserByPhoneOrEmail(cleanEmail));

  if (existing) {
    return res.status(409).json({
      error: 'An account with this phone number or email is already registered. Please log in with your password.',
    });
  }

  const selectedRole = role === 'buyer' || role === 'wholesaler' ? 'buyer' : 'farmer';

  const newUser = dbManager.createUser({
    fullName: fullName.trim(),
    phoneNumber: cleanPhone || '+237 600 00 00 00',
    email: cleanEmail || '',
    preferredLanguage: preferredLanguage || 'en',
    location: location ? location.trim() : (selectedRole === 'farmer' ? 'Santa Market, Bamenda' : 'Marché Sandaga, Douala'),
    region: region || (selectedRole === 'farmer' ? 'North West' : 'Littoral'),
    role: selectedRole,
    farmerType: farmerType || (selectedRole === 'farmer' ? 'Food Crop Farmer' : undefined),
    businessName: businessName ? businessName.trim() : '',
    passwordHash: hashPassword(password.trim()),
  });

  res.status(201).json({
    user: newUser,
    token: issueToken(newUser),
    message: `Account created successfully! Welcome, ${newUser.fullName}.`,
  });
});

app.post('/api/auth/login', rateLimit(20), (req, res) => {
  const { identifier, password } = req.body;

  if (!identifier || !identifier.trim()) {
    return res.status(400).json({ error: 'Phone number or email is required.' });
  }

  if (!password || !password.trim()) {
    return res.status(400).json({ error: 'Password is required to log in.' });
  }

  const rawUser = dbManager.findRawUserByPhoneOrEmail(identifier.trim());

  if (!rawUser) {
    return res.status(401).json({
      error: 'No account found with this phone number or email. Please register first.',
    });
  }

  // Verify password
  if (!rawUser.passwordHash || !verifyPassword(password.trim(), rawUser.passwordHash)) {
    return res.status(401).json({
      error: 'Incorrect password. Please verify your password and try again.',
    });
  }

  if (process.env.NODE_ENV === 'production' && DEMO_ACCOUNT_IDS.has(rawUser.id)) {
    return res.status(403).json({ error: 'Demo accounts are disabled in production. Please register a new account.' });
  }

  const { passwordHash, sessionToken, ...safeUser } = rawUser;

  // Upgrade seeded legacy demo passwords after their first successful sign-in.
  if (!rawUser.passwordHash.startsWith('scrypt:')) {
    dbManager.updateUser(rawUser.id, { passwordHash: hashPassword(password.trim()) } as any);
  }

  res.json({
    user: safeUser,
    token: issueToken(safeUser),
    message: `Welcome back, ${safeUser.fullName}!`,
  });
});

app.get('/api/auth/verify', requireAuth, (req: AuthenticatedRequest, res) => {
  const user = req.user;
  if (!user) {
    return res.status(401).json({ error: 'Session expired or user not found. Please log in again.' });
  }
  res.json({ user });
});

app.patch('/api/users/me', requireAuth, (req: AuthenticatedRequest, res) => {
  const { fullName, phoneNumber, email, location, region, businessName, farmSize } = req.body;
  const updates: Partial<User> = {};
  if (typeof fullName === 'string' && fullName.trim()) updates.fullName = fullName.trim().slice(0, 100);
  if (typeof phoneNumber === 'string' && phoneNumber.trim()) updates.phoneNumber = phoneNumber.trim().slice(0, 30);
  if (typeof email === 'string') updates.email = email.trim().toLowerCase().slice(0, 254);
  if (typeof location === 'string' && location.trim()) updates.location = location.trim().slice(0, 120);
  if (typeof region === 'string' && region.trim()) updates.region = region.trim().slice(0, 60);
  if (typeof businessName === 'string') updates.businessName = businessName.trim().slice(0, 120);
  if (farmSize !== undefined) {
    const size = positiveNumber(farmSize);
    if (!size) return res.status(400).json({ error: 'Farm size must be a positive number.' });
    updates.farmSize = size;
  }
  if (Object.keys(updates).length === 0) return res.status(400).json({ error: 'No valid profile changes supplied.' });
  const duplicate = (updates.phoneNumber && dbManager.findRawUserByPhoneOrEmail(updates.phoneNumber)) ||
    (updates.email && dbManager.findRawUserByPhoneOrEmail(updates.email));
  if (duplicate && duplicate.id !== req.user!.id) return res.status(409).json({ error: 'That phone number or email is already in use.' });
  const user = dbManager.updateUser(req.user!.id, updates);
  res.json({ user });
});

// 3. Farmers Marketplace Listings (Produce & Buy Requests)
app.get('/api/marketplace/listings', (req, res) => {
  const { type, category, region, search } = req.query as {
    type?: string;
    category?: string;
    region?: string;
    search?: string;
  };
  const listings = dbManager.getListings({ type, category, region, search });
  res.json({ listings, count: listings.length });
});

app.get('/api/marketplace/listings/:id', (req, res) => {
  const listing = dbManager.getListingById(req.params.id);
  if (!listing) {
    return res.status(404).json({ error: 'Listing not found' });
  }
  res.json({ listing });
});

app.post('/api/marketplace/listings', requireAuth, (req: AuthenticatedRequest, res) => {
  const {
    type,
    title,
    titleFr,
    cropName,
    category,
    priceFcfa,
    priceUnit,
    quantity,
    minOrderQuantity,
    description,
    imageUrl,
    region,
    townOrMarket,
    posterId,
    posterName,
    posterRole,
    phoneNumber,
    whatsappNumber,
    qualityGrade,
    deliveryOptions,
  } = req.body;

  const validPrice = positiveNumber(priceFcfa);
  const validQuantity = positiveNumber(quantity);
  if (!title || !validPrice || !validQuantity || !['sell', 'buy'].includes(type || 'sell')) {
    return res.status(400).json({ error: 'Title, price, and quantity are required.' });
  }

  const newListing = dbManager.createListing({
    type: type || 'sell',
    title,
    titleFr: titleFr || title,
    cropName: cropName || title,
    category: category || 'Vegetables',
    priceFcfa: validPrice,
    priceUnit: priceUnit || 'bag (50kg)',
    quantity: validQuantity,
    minOrderQuantity: Number(minOrderQuantity) || 1,
    description: description || 'Quality produce sourced from Cameroon farms.',
    imageUrl:
      imageUrl ||
      'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=600&q=80',
    region: region || 'North West',
    townOrMarket: townOrMarket || 'Santa Market',
    posterId: req.user!.id,
    posterName: req.user!.fullName,
    posterRole: req.user!.role === 'farmer' ? 'Farmer' : 'Wholesaler',
    phoneNumber: req.user!.phoneNumber,
    whatsappNumber: req.user!.phoneNumber.replace(/\D/g, ''),
    qualityGrade: qualityGrade || 'Grade A (Export / Premium)',
    deliveryOptions: deliveryOptions || 'Pickup at farm or transport arranged.',
    status: 'active',
  });

  res.status(201).json({ listing: newListing, message: 'Marketplace listing published successfully!' });
});

app.patch('/api/marketplace/listings/:id/status', requireAuth, (req: AuthenticatedRequest, res) => {
  const { status } = req.body;
  const listing = dbManager.getListingById(req.params.id);
  if (!listing || listing.posterId !== req.user!.id) return res.status(403).json({ error: 'You can only update your own listings.' });
  if (!['active', 'negotiating', 'completed'].includes(status)) return res.status(400).json({ error: 'Invalid listing status.' });
  const updated = dbManager.updateListingStatus(req.params.id, status);
  if (!updated) {
    return res.status(404).json({ error: 'Listing not found' });
  }
  res.json({ listing: updated });
});

app.delete('/api/marketplace/listings/:id', requireAuth, (req: AuthenticatedRequest, res) => {
  const listing = dbManager.getListingById(req.params.id);
  if (!listing || listing.posterId !== req.user!.id) return res.status(403).json({ error: 'You can only delete your own listings.' });
  const success = dbManager.deleteListing(req.params.id);
  if (!success) {
    return res.status(404).json({ error: 'Listing not found' });
  }
  res.json({ message: 'Listing removed successfully' });
});

// 4. Buyer & Seller Inquiries / In-App Negotiations
app.get('/api/marketplace/inquiries', requireAuth, (req: AuthenticatedRequest, res) => {
  const inquiries = dbManager.getInquiries(req.user!.id);
  res.json({ inquiries });
});

app.post('/api/marketplace/inquiries', requireAuth, (req: AuthenticatedRequest, res) => {
  const {
    listingId,
    listingTitle,
    senderId,
    senderName,
    senderPhone,
    senderRole,
    receiverId,
    receiverName,
    offeredPriceFcfa,
    requestedQuantity,
    messageText,
  } = req.body;

  const listing = dbManager.getListingById(listingId);
  if (!listingId || !messageText || !listing || listing.posterId === req.user!.id) {
    return res.status(400).json({ error: 'Listing ID and message are required' });
  }

  const inq = dbManager.createInquiry({
    listingId,
    listingTitle: listingTitle || 'Produce Listing',
    senderId: req.user!.id,
    senderName: req.user!.fullName,
    senderPhone: req.user!.phoneNumber,
    senderRole: req.user!.role,
    receiverId: listing.posterId,
    receiverName: listing.posterName,
    offeredPriceFcfa: offeredPriceFcfa ? Number(offeredPriceFcfa) : undefined,
    requestedQuantity: requestedQuantity ? Number(requestedQuantity) : undefined,
    messageText,
  });

  res.status(201).json({ inquiry: inq, message: 'Offer/Inquiry sent to seller successfully!' });
});

app.patch('/api/marketplace/inquiries/:id/status', requireAuth, (req: AuthenticatedRequest, res) => {
  const { status } = req.body;
  const inquiry = dbManager.getInquiries(req.user!.id).find((item) => item.id === req.params.id);
  if (!inquiry || inquiry.receiverId !== req.user!.id) return res.status(403).json({ error: 'Only the recipient can update this inquiry.' });
  if (!['accepted', 'declined', 'replied'].includes(status)) return res.status(400).json({ error: 'Invalid inquiry status.' });
  const updated = dbManager.updateInquiryStatus(req.params.id, status);
  if (!updated) {
    return res.status(404).json({ error: 'Inquiry not found' });
  }
  res.json({ inquiry: updated });
});

// 5. Cameroon Agrochemical Stores & Registered Chemicals
app.get('/api/agro-stores', (req, res) => {
  const region = req.query.region as string | undefined;
  const stores = dbManager.getAgroStores(region);
  res.json({ stores });
});

app.get('/api/chemicals', (req, res) => {
  const category = req.query.category as string | undefined;
  const chemicals = dbManager.getChemicals(category);
  res.json({ chemicals });
});

// 6. Crop Doctor (Plant Disease Detection + Cameroon Chemicals + Nearest Farmers Houses)
app.get('/api/crop-doctor/diseases', (req, res) => {
  res.json({ diseases: DISEASE_KNOWLEDGE_BASE });
});

app.post('/api/crop-doctor/diagnose', requireAuth, rateLimit(10), requireFarmer, async (req: AuthenticatedRequest, res) => {
  try {
    const { imageBase64, mimeType, cropHint } = req.body;
    if (typeof imageBase64 !== 'string' || imageBase64.length > 18_000_000 || !['image/jpeg', 'image/png', 'image/webp'].includes(mimeType || 'image/jpeg')) {
      return res.status(400).json({ error: 'Image base64 data is required' });
    }

    const diagnosis = await diagnoseCropImage(
      imageBase64,
      mimeType || 'image/jpeg',
      cropHint,
      req.user!.region
    );

    res.json(diagnosis);
  } catch (err: any) {
    console.error('Crop Doctor diagnosis error:', err);
    res.status(500).json({ error: err.message || 'Crop disease screening failed' });
  }
});

app.get('/api/crop-doctor/records', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  res.json({ records: dbManager.getDiseaseRecords(req.user!.id) });
});

app.post('/api/crop-doctor/records', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  const {
    crop,
    imageUrl,
    predictedDisease,
    confidence,
    severity,
    symptoms,
    recommendation,
    chemicalsRecommended,
    nearestStoreRecommended,
    notes,
  } = req.body;

  const record = dbManager.saveDiseaseRecord({
    farmerId: req.user!.id,
    crop: crop || 'Tomato',
    imageUrl,
    predictedDisease: predictedDisease || 'Healthy Plant',
    confidence: Number(confidence) || 90,
    severity: severity || 'Medium',
    symptoms: symptoms || [],
    recommendation: recommendation || 'Follow routine scouting.',
    chemicalsRecommended: chemicalsRecommended || [],
    nearestStoreRecommended: nearestStoreRecommended || 'Maison du Paysan',
    notes,
  });

  res.status(201).json({ record, message: 'Diagnosis saved to medical history' });
});

// 7. Grounded AI Farm & Market Assistant & Voice Intent Layer
app.post('/api/ai/assistant', requireAuth, rateLimit(30), async (req: AuthenticatedRequest, res) => {
  try {
    const { message } = req.body;
    if (typeof message !== 'string' || !message.trim() || message.length > 2000) return res.status(400).json({ error: 'Message must be between 1 and 2,000 characters.' });
    const response = await askAIFarmAssistant(message.trim(), { location: req.user!.location, region: req.user!.region, role: req.user!.role });
    res.json(response);
  } catch (err: any) {
    console.error('AI assistant error:', err);
    res.status(500).json({ error: err.message || 'AI assistant failed' });
  }
});

app.post('/api/voice/intent', requireAuth, rateLimit(30), async (req: AuthenticatedRequest, res) => {
  try {
    const { query } = req.body;
    if (typeof query !== 'string' || !query.trim() || query.length > 1000) {
      return res.status(400).json({ error: 'Query text or transcription is required' });
    }
    const intentResult = await extractVoiceIntent(query.trim(), { role: req.user!.role, region: req.user!.region, name: req.user!.fullName });
    res.json(intentResult);
  } catch (err: any) {
    console.error('Voice intent parsing error:', err);
    res.status(500).json({ error: err.message || 'Voice intent processing failed' });
  }
});

// 8. Plant Knowledge Encyclopedia
app.get('/api/plants', (req, res) => {
  const { category, search } = req.query as { category?: string; search?: string };
  const plants = dbManager.getPlants(category, search);
  res.json({ plants });
});

app.get('/api/plants/:id', (req, res) => {
  const plant = dbManager.getPlantById(req.params.id);
  if (!plant) return res.status(404).json({ error: 'Plant guide not found' });
  res.json({ plant });
});

// 9. Farm Management: Expenses, Sales & Profitability
app.get('/api/farm/expenses', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  const expenses = dbManager.getExpenses(req.user!.id);
  res.json({ expenses });
});

app.post('/api/farm/expenses', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  const { farmerId, farmId, date, category, amountFcfa, description, paymentMethod, receiptUrl } = req.body;
  const amount = positiveNumber(amountFcfa);
  if (!category || !amount) {
    return res.status(400).json({ error: 'Category and amount are required' });
  }

  const expense = dbManager.createExpense({
    farmerId: req.user!.id,
    farmId: farmId || 'farm-1',
    date: date || new Date().toISOString().split('T')[0],
    category,
    amountFcfa: amount,
    description: description || category,
    paymentMethod: paymentMethod || 'Cash',
    receiptUrl,
  });

  res.status(201).json({ expense, message: 'Expense recorded successfully' });
});

app.delete('/api/farm/expenses/:id', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  if (dbManager.getExpenseById(req.params.id)?.farmerId !== req.user!.id) return res.status(403).json({ error: 'You can only delete your own expenses.' });
  const success = dbManager.deleteExpense(req.params.id);
  if (!success) return res.status(404).json({ error: 'Expense not found' });
  res.json({ message: 'Expense deleted successfully' });
});

app.get('/api/farm/sales', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  const sales = dbManager.getSales(req.user!.id);
  res.json({ sales });
});

app.post('/api/farm/sales', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  const { farmerId, farmId, date, cropName, quantity, unit, unitPriceFcfa, totalAmountFcfa, buyerName, buyerPhone, paymentStatus, paymentMethod, notes } = req.body;
  const validQuantity = positiveNumber(quantity);
  const validTotal = positiveNumber(totalAmountFcfa);
  if (!cropName || !validQuantity || !validTotal) {
    return res.status(400).json({ error: 'Crop, quantity and total amount are required' });
  }

  const sale = dbManager.createSale({
    farmerId: req.user!.id,
    farmId: farmId || 'farm-1',
    date: date || new Date().toISOString().split('T')[0],
    cropName,
    quantity: validQuantity,
    unit: unit || 'kg',
    pricePerUnitFcfa: positiveNumber(unitPriceFcfa) || Math.round(validTotal / validQuantity),
    unitPriceFcfa: positiveNumber(unitPriceFcfa) || Math.round(validTotal / validQuantity),
    totalAmountFcfa: validTotal,
    buyerName: buyerName || 'Local Buyer / Market',
    buyerPhone,
    paymentStatus: paymentStatus || 'paid',
    paymentMethod: paymentMethod || 'Cash',
    notes,
  });

  res.status(201).json({ sale, message: 'Farm harvest sale recorded successfully' });
});

app.delete('/api/farm/sales/:id', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  if (dbManager.getSaleById(req.params.id)?.farmerId !== req.user!.id) return res.status(403).json({ error: 'You can only delete your own sales.' });
  const success = dbManager.deleteSale(req.params.id);
  if (!success) return res.status(404).json({ error: 'Sale not found' });
  res.json({ message: 'Sale deleted successfully' });
});

app.get('/api/farm/analytics', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  const analytics = dbManager.getFarmAnalytics(req.user!.id);
  res.json({ analytics });
});

// 10. Marketplace Orders & Tracking
app.get('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
  const orders = dbManager.getOrders(req.user!.id);
  res.json({ orders });
});

app.post('/api/orders', requireAuth, (req: AuthenticatedRequest, res) => {
  const { listingId, listingTitle, cropName, buyerId, buyerName, buyerPhone, buyerLocation, sellerId, sellerName, sellerPhone, quantity, unit, unitPriceFcfa, totalPriceFcfa, paymentMethod, deliveryOption, deliveryAddress, notes } = req.body;

  const listing = dbManager.getListingById(listingId);
  const validQuantity = positiveNumber(quantity);
  const validTotal = positiveNumber(totalPriceFcfa);
  if (!listing || listing.posterId === req.user!.id || !validQuantity || !validTotal) {
    return res.status(400).json({ error: 'Missing required order details' });
  }

  const order = dbManager.createOrder({
    listingId,
    listingTitle: listingTitle || 'Farm Produce',
    cropName: cropName || 'Produce',
    buyerId: req.user!.id,
    buyerName: req.user!.fullName,
    buyerPhone: req.user!.phoneNumber,
    buyerLocation: req.user!.location,
    sellerId: listing.posterId,
    sellerName: listing.posterName,
    sellerPhone: listing.phoneNumber,
    quantity: validQuantity,
    unit: unit || 'kg',
    unitPriceFcfa: Number(unitPriceFcfa),
    totalPriceFcfa: validTotal,
    paymentMethod: paymentMethod || 'cash_on_delivery',
    deliveryOption: deliveryOption || 'pickup',
    deliveryAddress,
    notes,
  });

  res.status(201).json({ order, message: `Order #${order.id} placed successfully!` });
});

app.patch('/api/orders/:id/status', requireAuth, (req: AuthenticatedRequest, res) => {
  const { status } = req.body;
  if (!status) return res.status(400).json({ error: 'Status is required' });
  const order = dbManager.getOrderById(req.params.id);
  if (!order || ![order.buyerId, order.sellerId].includes(req.user!.id)) return res.status(403).json({ error: 'You do not have access to this order.' });
  if (!['PENDING', 'CONFIRMED', 'PROCESSING', 'READY', 'COMPLETED', 'CANCELLED', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].includes(status)) return res.status(400).json({ error: 'Invalid order status.' });
  const updated = dbManager.updateOrderStatus(req.params.id, status);
  if (!updated) return res.status(404).json({ error: 'Order not found' });
  res.json({ order: updated, message: `Order #${updated.id} is now ${status}` });
});

app.post('/api/orders/:id/review', requireAuth, (req: AuthenticatedRequest, res) => {
  const { rating, comment } = req.body;
  const order = dbManager.getOrderById(req.params.id);
  if (!order || order.buyerId !== req.user!.id) return res.status(403).json({ error: 'Only the buyer may review an order.' });
  if (!Number.isInteger(Number(rating)) || Number(rating) < 1 || Number(rating) > 5) return res.status(400).json({ error: 'Rating must be between 1 and 5.' });
  const reviewed = dbManager.reviewOrder(req.params.id, Number(rating) || 5, comment || '');
  if (!reviewed) return res.status(404).json({ error: 'Order not found' });
  res.json({ order: reviewed, message: 'Review saved! Thank you.' });
});

// 11. Agricultural Experts Consultations
app.get('/api/experts', (req, res) => {
  const experts = dbManager.getExperts();
  res.json({ experts });
});

app.get('/api/experts/requests', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  const requests = dbManager.getExpertRequests(req.user!.id);
  res.json({ requests });
});

app.post('/api/experts/requests', requireAuth, requireFarmer, (req: AuthenticatedRequest, res) => {
  const { expertId, expertName, crop, issueSummary, imageUrl, aiDiagnosisSummary } = req.body;

  if (!crop || !issueSummary) {
    return res.status(400).json({ error: 'Crop and issue description are required' });
  }

  const newRequest = dbManager.createExpertRequest({
    farmerId: req.user!.id,
    farmerName: req.user!.fullName,
    farmerPhone: req.user!.phoneNumber,
    farmerLocation: `${req.user!.location}, ${req.user!.region}`,
    expertId: expertId || 'exp-dr-forcha',
    expertName: expertName || 'Dr. Joseph Forcha',
    crop,
    issueSummary,
    imageUrl,
    aiDiagnosisSummary,
  });

  res.status(201).json({ request: newRequest, message: 'Consultation request submitted to expert.' });
});

app.post('/api/experts/requests/:id/reply', requireAuth, (req: AuthenticatedRequest, res) => {
  if (req.user!.role !== 'admin') return res.status(403).json({ error: 'Only authorized staff can reply to expert requests.' });
  const { expertResponse, prescribedTreatment } = req.body;
  if (!expertResponse) return res.status(400).json({ error: 'Response is required' });

  const updated = dbManager.replyExpertRequest(req.params.id, expertResponse, prescribedTreatment);
  if (!updated) return res.status(404).json({ error: 'Consultation request not found' });
  res.json({ request: updated, message: 'Expert advice sent to farmer.' });
});

// 12. App Notifications Center
app.get('/api/notifications', requireAuth, (req: AuthenticatedRequest, res) => {
  const notifications = dbManager.getNotifications(req.user!.id);
  res.json({ notifications });
});

app.patch('/api/notifications/:id/read', requireAuth, (req: AuthenticatedRequest, res) => {
  const notification = dbManager.getNotifications(req.user!.id).find((item) => item.id === req.params.id);
  if (!notification) return res.status(403).json({ error: 'You do not have access to this notification.' });
  const ok = dbManager.markNotificationRead(req.params.id);
  res.json({ success: ok });
});

app.post('/api/notifications/read-all', requireAuth, (req: AuthenticatedRequest, res) => {
  dbManager.markAllNotificationsRead(req.user!.id);
  res.json({ success: true });
});

// 13. Weather, Markets & Crops
app.get('/api/weather', (req, res) => {
  const region = (req.query.region as string) || 'North West';
  const weather = CAMEROON_WEATHER_DATA[region] || CAMEROON_WEATHER_DATA['North West'];
  res.json({ weather, availableRegions: Object.keys(CAMEROON_WEATHER_DATA) });
});

app.get('/api/crops', (req, res) => {
  res.json({ crops: CAMEROON_CROPS });
});

app.get('/api/markets', (req, res) => {
  res.json({ markets: CAMEROON_MARKETS });
});

// ----------------------------------------------------
// VITE INTEGRATION / PRODUCTION STATIC SERVING
// ----------------------------------------------------

async function startServer() {
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`🌿 FarmGuard Cameroon Marketplace & Crop Doctor running on http://0.0.0.0:${PORT}`);
    console.log(`Environment: ${config.nodeEnv}`);
  });
}

startServer();
