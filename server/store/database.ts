import {
  User,
  Farm,
  MarketplaceListing,
  InquiryMessage,
  AgroStore,
  ChemicalTreatment,
  DiseaseRecord,
  PlantKnowledge,
  AgriculturalExpert,
  FarmExpense,
  FarmSale,
  FarmAnalytics,
  MarketplaceOrder,
  OrderStatus,
  ExpertRequest,
  AppNotification,
} from '../../src/types/index.js';
import {
  CAMEROON_MARKETPLACE_LISTINGS,
  CAMEROON_AGRO_STORES,
  CAMEROON_CHEMICAL_TREATMENTS,
  CAMEROON_PLANT_KNOWLEDGE,
  CAMEROON_AGRICULTURAL_EXPERTS,
  CAMEROON_INITIAL_EXPENSES,
  CAMEROON_INITIAL_SALES,
  CAMEROON_INITIAL_ORDERS,
  CAMEROON_INITIAL_NOTIFICATIONS,
} from '../data/cameroonData.js';
import fs from 'node:fs';
import path from 'node:path';

export interface StoredUser extends User {
  passwordHash?: string;
  sessionToken?: string;
}

export interface DatabaseState {
  users: StoredUser[];
  farms: Farm[];
  listings: MarketplaceListing[];
  inquiries: InquiryMessage[];
  agroStores: AgroStore[];
  chemicals: ChemicalTreatment[];
  diseaseRecords: DiseaseRecord[];
  plants: PlantKnowledge[];
  experts: AgriculturalExpert[];
  expertRequests: ExpertRequest[];
  expenses: FarmExpense[];
  sales: FarmSale[];
  orders: MarketplaceOrder[];
  notifications: AppNotification[];
}

export const initialDatabase: DatabaseState = {
  users: [
    {
      id: 'usr-farmer-tanyi',
      fullName: 'Tanyi Emmanuel',
      phoneNumber: '+237 677 89 45 12',
      email: 'tanyi.farmer@farmguard.cm',
      preferredLanguage: 'en',
      location: 'Santa / Bamenda',
      region: 'North West',
      role: 'farmer',
      farmerType: 'Highland Potato & Maize Farmer',
      businessName: 'Santa Green Valley Farms',
      farmSize: 3.5,
      farmSizeUnit: 'hectares',
      mainCrops: ['Irish Potatoes', 'Maize', 'Carrots', 'Cabbage'],
      farmingExperienceYears: 12,
      canBuy: true,
      canSell: true,
      passwordHash: 'farmer123', // Default demo password
      createdAt: '2026-01-15T08:00:00Z',
    },
    {
      id: 'usr-buyer-grace',
      fullName: 'Mama Grace Ndeh',
      phoneNumber: '+237 675 33 22 11',
      email: 'mama.grace.sandaga@farmguard.cm',
      preferredLanguage: 'en',
      location: 'Marché Sandaga, Douala',
      region: 'Littoral',
      role: 'buyer',
      businessName: 'Grace Agro Wholesale & Buyam-Sellam Trading',
      canBuy: true,
      canSell: true,
      passwordHash: 'buyer123', // Default demo password
      createdAt: '2026-02-10T10:00:00Z',
    },
  ],
  farms: [
    {
      id: 'farm-1',
      farmerId: 'usr-farmer-tanyi',
      farmName: 'Santa Highland Agro-Farm',
      location: 'Santa Sub-Division, Mezam',
      region: 'North West',
      division: 'Mezam',
      village: 'Santa Central',
      farmSize: 3.5,
      farmSizeUnit: 'hectares',
      soilType: 'Volcanic Dark Loam (High Organic Matter)',
      mainCrops: ['Irish Potatoes', 'Maize', 'Vegetables'],
      createdAt: '2026-02-01T09:00:00Z',
    },
  ],
  listings: [...CAMEROON_MARKETPLACE_LISTINGS],
  inquiries: [
    {
      id: 'inq-1',
      listingId: 'list-potatoes-santa-1',
      listingTitle: 'Fresh Highland Irish Potatoes (Cipira Variety) - 50kg Bags',
      senderId: 'usr-buyer-grace',
      senderName: 'Mama Grace Wholesale',
      senderPhone: '+237 675 33 22 11',
      senderRole: 'Wholesaler (Douala)',
      receiverId: 'usr-farmer-tanyi',
      receiverName: 'Tanyi Emmanuel',
      offeredPriceFcfa: 21500,
      requestedQuantity: 50,
      messageText: 'Hello Mr. Tanyi, I can take 50 bags immediately if you can load them on the Bafoussam truck by Thursday morning. What is your best cash price?',
      status: 'pending',
      createdAt: '2026-08-15T14:30:00Z',
    },
    {
      id: 'inq-2',
      listingId: 'list-buy-potatoes-douala-3',
      listingTitle: 'URGENT BUY REQUEST: Looking for 100 Bags of Irish Potatoes in Douala',
      senderId: 'usr-farmer-tanyi',
      senderName: 'Tanyi Emmanuel',
      senderPhone: '+237 677 89 45 12',
      senderRole: 'Farmer (Santa)',
      receiverId: 'usr-buyer-grace',
      receiverName: 'Mama Grace Wholesale',
      offeredPriceFcfa: 24000,
      requestedQuantity: 100,
      messageText: 'Hello Mama Grace, I have 100 bags of clean Cipira potatoes ready at our Santa warehouse. We can arrange direct transport to Sandaga. Please call or WhatsApp me.',
      status: 'accepted',
      createdAt: '2026-08-15T16:15:00Z',
    },
  ],
  agroStores: [...CAMEROON_AGRO_STORES],
  chemicals: [...CAMEROON_CHEMICAL_TREATMENTS],
  diseaseRecords: [
    {
      id: 'disrec-1',
      farmerId: 'usr-farmer-tanyi',
      farmId: 'farm-1',
      crop: 'Tomato',
      imageUrl: 'https://images.unsplash.com/photo-1592417817098-8f3d6eb22513?auto=format&fit=crop&w=600&q=80',
      predictedDisease: 'Tomato Early Blight',
      confidence: 94,
      severity: 'Medium',
      symptoms: ['Dark concentric brown rings on lower leaves', 'Yellow halo surrounding lesions'],
      recommendation: 'Apply Mancozeb 80% WP or Nordox 75 WG immediately. Remove severely damaged lower leaves.',
      chemicalsRecommended: ['Mancozeb 80% WP', 'Nordox 75 WG'],
      nearestStoreRecommended: 'Maison du Paysan - Santa Branch',
      date: '2026-08-14T11:20:00Z',
      notes: 'Detected in Santa field section B.',
    },
  ],
  plants: [...CAMEROON_PLANT_KNOWLEDGE],
  experts: [...CAMEROON_AGRICULTURAL_EXPERTS],
  expertRequests: [
    {
      id: 'expreq-1',
      farmerId: 'usr-farmer-tanyi',
      farmerName: 'Tanyi Emmanuel',
      farmerPhone: '+237 677 89 45 12',
      farmerLocation: 'Santa, North West',
      expertId: 'exp-dr-forcha',
      expertName: 'Dr. Joseph Forcha, PhD',
      crop: 'Irish Potato',
      issueSummary: 'Leaves developing dark greasy lesions following continuous rain; need confirmation between Late Blight vs Bacterial Wilt.',
      imageUrl: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=600&q=80',
      aiDiagnosisSummary: 'Possible Potato Late Blight (Phytophthora infestans) with 91% confidence.',
      status: 'resolved',
      expertResponse: 'Hello Mr. Tanyi. The water-soaked lesions with white sporulation on leaf undersides confirm Late Blight aggravated by the 88% humidity. Avoid overhead irrigation and apply Ridomil Gold 66 WP at 50g/15L knapsack immediately.',
      prescribedTreatment: 'Ridomil Gold Plus 66 WP (50g/15L) + Hill up soil ridges to protect tubers from spores.',
      createdAt: '2026-08-14T08:30:00Z',
      repliedAt: '2026-08-14T11:45:00Z',
    },
  ],
  expenses: [...CAMEROON_INITIAL_EXPENSES],
  sales: [...CAMEROON_INITIAL_SALES],
  orders: [...CAMEROON_INITIAL_ORDERS],
  notifications: [...CAMEROON_INITIAL_NOTIFICATIONS],
};

class DatabaseManager {
  private db: DatabaseState;
  private readonly databaseFile = path.join(process.cwd(), 'data', 'farmguard.db.json');

  constructor() {
    this.db = this.load();
  }

  private load(): DatabaseState {
    try {
      if (fs.existsSync(this.databaseFile)) {
        return JSON.parse(fs.readFileSync(this.databaseFile, 'utf8')) as DatabaseState;
      }
    } catch (error) {
      console.error('Could not load FarmGuard data; starting from seed data.', error);
    }
    const seeded = structuredClone(initialDatabase);
    this.persist(seeded);
    return seeded;
  }

  private persist(data = this.db): void {
    fs.mkdirSync(path.dirname(this.databaseFile), { recursive: true });
    const temporaryFile = `${this.databaseFile}.tmp`;
    fs.writeFileSync(temporaryFile, JSON.stringify(data, null, 2), 'utf8');
    fs.renameSync(temporaryFile, this.databaseFile);
  }

  // --- Users ---
  getUsers(): User[] {
    return this.db.users.map(({ passwordHash, sessionToken, ...safeUser }) => safeUser);
  }

  getUserById(id: string): User | undefined {
    const user = this.db.users.find((u) => u.id === id);
    if (!user) return undefined;
    const { passwordHash, sessionToken, ...safeUser } = user;
    return safeUser;
  }

  getRawUserById(id: string): StoredUser | undefined {
    return this.db.users.find((u) => u.id === id);
  }

  findRawUserByPhoneOrEmail(identifier: string): StoredUser | undefined {
    const cleanId = identifier.trim().toLowerCase();
    return this.db.users.find(
      (u) =>
        (u.email && u.email.toLowerCase() === cleanId) ||
        (u.phoneNumber && u.phoneNumber.replace(/\s+/g, '') === cleanId.replace(/\s+/g, '')) ||
        (u.phoneNumber && u.phoneNumber.toLowerCase().includes(cleanId)) ||
        (u.fullName && u.fullName.toLowerCase() === cleanId)
    );
  }

  findUserByPhoneOrEmail(identifier: string): User | undefined {
    const user = this.findRawUserByPhoneOrEmail(identifier);
    if (!user) return undefined;
    const { passwordHash, sessionToken, ...safeUser } = user;
    return safeUser;
  }

  createUser(user: Omit<StoredUser, 'id' | 'createdAt'>): User {
    const newUser: StoredUser = {
      ...user,
      id: `usr-${Date.now()}`,
      canBuy: true,
      canSell: true,
      createdAt: new Date().toISOString(),
    };
    this.db.users.push(newUser);
    this.persist();

    if (user.role === 'farmer') {
      this.db.farms.push({
        id: `farm-${Date.now()}`,
        farmerId: newUser.id,
        farmName: `${user.fullName}'s Farm`,
        location: user.location,
        region: user.region,
        division: 'Mezam',
        village: user.location,
        farmSize: user.farmSize || 2.0,
        farmSizeUnit: 'hectares',
        soilType: 'Fertile Agricultural Soil',
        mainCrops: user.mainCrops || ['Maize', 'Vegetables', 'Cassava'],
        createdAt: new Date().toISOString(),
      });
    }

    const { passwordHash, sessionToken, ...safeUser } = newUser;
    return safeUser;
  }

  updateUser(id: string, updates: Partial<User>): User | undefined {
    const userIndex = this.db.users.findIndex((u) => u.id === id);
    if (userIndex === -1) return undefined;
    this.db.users[userIndex] = {
      ...this.db.users[userIndex],
      ...updates,
    };
    this.persist();
    const { passwordHash, sessionToken, ...safeUser } = this.db.users[userIndex];
    return safeUser;
  }

  // --- Farms ---
  getFarms(farmerId?: string): Farm[] {
    if (farmerId) {
      return this.db.farms.filter((f) => f.farmerId === farmerId);
    }
    return this.db.farms;
  }

  updateFarm(id: string, updates: Partial<Farm>): Farm | undefined {
    const farmIndex = this.db.farms.findIndex((f) => f.id === id);
    if (farmIndex === -1) return undefined;
    this.db.farms[farmIndex] = { ...this.db.farms[farmIndex], ...updates };
    return this.db.farms[farmIndex];
  }

  // --- Plant Knowledge Guide ---
  getPlants(category?: string, search?: string): PlantKnowledge[] {
    let result = this.db.plants;
    if (category && category !== 'all') {
      result = result.filter((p) => p.category.toLowerCase() === category.toLowerCase());
    }
    if (search && search.trim()) {
      const q = search.toLowerCase();
      result = result.filter(
        (p) =>
          p.name.toLowerCase().includes(q) ||
          p.nameFr.toLowerCase().includes(q) ||
          p.scientificName.toLowerCase().includes(q) ||
          p.description.toLowerCase().includes(q) ||
          p.agriculturalImportance.toLowerCase().includes(q)
      );
    }
    return result;
  }

  getPlantById(id: string): PlantKnowledge | undefined {
    return this.db.plants.find((p) => p.id === id);
  }

  // --- Farm Management: Expenses ---
  getExpenses(farmerId?: string): FarmExpense[] {
    const list = farmerId ? this.db.expenses.filter((e) => e.farmerId === farmerId) : this.db.expenses;
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  createExpense(expense: Omit<FarmExpense, 'id' | 'createdAt'>): FarmExpense {
    const newExpense: FarmExpense = {
      ...expense,
      id: `exp-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    this.db.expenses.unshift(newExpense);
    this.persist();
    return newExpense;
  }

  getExpenseById(id: string): FarmExpense | undefined {
    return this.db.expenses.find((expense) => expense.id === id);
  }

  deleteExpense(id: string): boolean {
    const initialLen = this.db.expenses.length;
    this.db.expenses = this.db.expenses.filter((e) => e.id !== id);
    const deleted = this.db.expenses.length < initialLen;
    if (deleted) this.persist();
    return deleted;
  }

  // --- Farm Management: Sales ---
  getSales(farmerId?: string): FarmSale[] {
    const list = farmerId ? this.db.sales.filter((s) => s.farmerId === farmerId) : this.db.sales;
    return list.sort((a, b) => new Date(b.date).getTime() - new Date(a.date).getTime());
  }

  createSale(sale: Omit<FarmSale, 'id' | 'createdAt'>): FarmSale {
    const newSale: FarmSale = {
      ...sale,
      id: `sale-${Date.now()}`,
      createdAt: new Date().toISOString(),
    };
    this.db.sales.unshift(newSale);
    this.persist();
    return newSale;
  }

  getSaleById(id: string): FarmSale | undefined {
    return this.db.sales.find((sale) => sale.id === id);
  }

  deleteSale(id: string): boolean {
    const initialLen = this.db.sales.length;
    this.db.sales = this.db.sales.filter((s) => s.id !== id);
    const deleted = this.db.sales.length < initialLen;
    if (deleted) this.persist();
    return deleted;
  }

  // --- Farm Analytics Engine ---
  getFarmAnalytics(farmerId: string): FarmAnalytics {
    const expenses = this.getExpenses(farmerId);
    const sales = this.getSales(farmerId);

    const totalExpensesFcfa = expenses.reduce((sum, e) => sum + e.amountFcfa, 0);
    const totalSalesFcfa = sales.reduce((sum, s) => sum + s.totalAmountFcfa, 0);
    const netBalanceFcfa = totalSalesFcfa - totalExpensesFcfa;

    const currentMonthPrefix = new Date().toISOString().substring(0, 7);
    const monthlyExpenses = expenses
      .filter((e) => e.date.startsWith(currentMonthPrefix))
      .reduce((sum, e) => sum + e.amountFcfa, 0);
    const monthlySales = sales
      .filter((s) => s.date.startsWith(currentMonthPrefix))
      .reduce((sum, s) => sum + s.totalAmountFcfa, 0);

    const catMap: Record<string, number> = {};
    expenses.forEach((e) => {
      catMap[e.category] = (catMap[e.category] || 0) + e.amountFcfa;
    });

    const topExpenseCategories = Object.entries(catMap)
      .map(([category, amountFcfa]) => ({
        category,
        amountFcfa,
        percentage: totalExpensesFcfa > 0 ? Math.round((amountFcfa / totalExpensesFcfa) * 100) : 0,
      }))
      .sort((a, b) => b.amountFcfa - a.amountFcfa);

    const cropSalesMap: Record<string, { totalRevenueFcfa: number; totalQuantity: number; unit: string }> = {};
    sales.forEach((s) => {
      if (!cropSalesMap[s.cropName]) {
        cropSalesMap[s.cropName] = { totalRevenueFcfa: 0, totalQuantity: 0, unit: s.unit };
      }
      cropSalesMap[s.cropName].totalRevenueFcfa += s.totalAmountFcfa;
      cropSalesMap[s.cropName].totalQuantity += s.quantity;
    });

    const topSellingCrops = Object.entries(cropSalesMap)
      .map(([cropName, data]) => ({
        cropName,
        ...data,
      }))
      .sort((a, b) => b.totalRevenueFcfa - a.totalRevenueFcfa);

    return {
      totalSalesFcfa,
      totalExpensesFcfa,
      netBalanceFcfa,
      monthlySalesFcfa: monthlySales,
      monthlyExpensesFcfa: monthlyExpenses,
      monthlyBalanceFcfa: monthlySales - monthlyExpenses,
      topExpenseCategories,
      topSellingCrops,
      salesCount: sales.length,
      expensesCount: expenses.length,
    };
  }

  // --- Marketplace Orders Engine ---
  getOrders(userId?: string): MarketplaceOrder[] {
    let list = this.db.orders;
    if (userId) {
      list = list.filter((o) => o.buyerId === userId || o.sellerId === userId);
    }
    return list.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getOrderById(id: string): MarketplaceOrder | undefined {
    return this.db.orders.find((o) => o.id === id);
  }

  createOrder(order: Omit<MarketplaceOrder, 'id' | 'createdAt' | 'updatedAt' | 'orderStatus'>): MarketplaceOrder {
    const newOrder: MarketplaceOrder = {
      ...order,
      id: `ord-${Date.now().toString().slice(-4)}`,
      orderStatus: 'PENDING',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
    this.db.orders.unshift(newOrder);
    this.persist();

    this.createNotification({
      userId: newOrder.sellerId,
      type: 'order',
      title: `New Order #${newOrder.id}!`,
      message: `${newOrder.buyerName} placed an order for ${newOrder.quantity} ${newOrder.unit} of ${newOrder.listingTitle} (${newOrder.totalPriceFcfa.toLocaleString()} FCFA).`,
      linkTab: 'orders',
    });

    return newOrder;
  }

  updateOrderStatus(id: string, status: OrderStatus): MarketplaceOrder | undefined {
    const order = this.db.orders.find((o) => o.id === id);
    if (order) {
      order.orderStatus = status;
      order.updatedAt = new Date().toISOString();
      this.persist();

      this.createNotification({
        userId: order.buyerId,
        type: 'order',
        title: `Order #${order.id} Updated`,
        message: `Your order status for ${order.listingTitle} is now ${status}.`,
        linkTab: 'orders',
      });
    }
    return order;
  }

  reviewOrder(id: string, rating: number, comment: string): MarketplaceOrder | undefined {
    const order = this.db.orders.find((o) => o.id === id);
    if (order) {
      order.reviewRating = rating;
      order.reviewComment = comment;
      this.persist();
      order.updatedAt = new Date().toISOString();
    }
    return order;
  }

  // --- Agricultural Experts & Consultations ---
  getExperts(): AgriculturalExpert[] {
    return this.db.experts;
  }

  getExpertRequests(farmerId?: string): ExpertRequest[] {
    if (farmerId) {
      return this.db.expertRequests.filter((r) => r.farmerId === farmerId);
    }
    return this.db.expertRequests.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  createExpertRequest(req: Omit<ExpertRequest, 'id' | 'createdAt' | 'status'>): ExpertRequest {
    const newReq: ExpertRequest = {
      ...req,
      id: `expreq-${Date.now()}`,
      status: 'submitted',
      createdAt: new Date().toISOString(),
    };
    this.db.expertRequests.unshift(newReq);
    this.persist();
    return newReq;
  }

  replyExpertRequest(id: string, expertResponse: string, prescribedTreatment?: string): ExpertRequest | undefined {
    const req = this.db.expertRequests.find((r) => r.id === id);
    if (req) {
      req.expertResponse = expertResponse;
      req.prescribedTreatment = prescribedTreatment;
      req.status = 'resolved';
      req.repliedAt = new Date().toISOString();

      this.createNotification({
        userId: req.farmerId,
        type: 'expert_reply',
        title: 'Agricultural Expert Replied!',
        message: `Dr./Ing. ${req.expertName || 'Agronomist'} replied to your consultation on ${req.crop}.`,
        linkTab: 'experts',
      });
    }
    return req;
  }

  // --- Notifications Center ---
  getNotifications(userId?: string): AppNotification[] {
    if (userId) {
      return this.db.notifications.filter((n) => n.userId === userId || n.userId === 'all');
    }
    return this.db.notifications;
  }

  createNotification(notif: Omit<AppNotification, 'id' | 'createdAt' | 'isRead'>): AppNotification {
    const newNotif: AppNotification = {
      ...notif,
      id: `notif-${Date.now()}`,
      isRead: false,
      createdAt: new Date().toISOString(),
    };
    this.db.notifications.unshift(newNotif);
    this.persist();
    return newNotif;
  }

  markNotificationRead(id: string): boolean {
    const notif = this.db.notifications.find((n) => n.id === id);
    if (notif) {
      notif.isRead = true;
      this.persist();
      return true;
    }
    return false;
  }

  markAllNotificationsRead(userId: string): void {
    this.db.notifications.forEach((n) => {
      if (n.userId === userId || n.userId === 'all') {
        n.isRead = true;
      }
    });
    this.persist();
  }

  // --- Marketplace Listings ---
  getListings(filters?: {
    type?: string;
    category?: string;
    region?: string;
    search?: string;
  }): MarketplaceListing[] {
    let result = [...this.db.listings];

    if (filters?.type && filters.type !== 'all') {
      result = result.filter((l) => l.type === filters.type);
    }
    if (filters?.category && filters.category !== 'all') {
      result = result.filter((l) => l.category.toLowerCase() === filters.category!.toLowerCase());
    }
    if (filters?.region && filters.region !== 'all') {
      result = result.filter((l) => l.region.toLowerCase().includes(filters.region!.toLowerCase()));
    }
    if (filters?.search && filters.search.trim()) {
      const q = filters.search.toLowerCase();
      result = result.filter(
        (l) =>
          l.title.toLowerCase().includes(q) ||
          l.cropName.toLowerCase().includes(q) ||
          l.townOrMarket.toLowerCase().includes(q) ||
          l.region.toLowerCase().includes(q) ||
          l.description.toLowerCase().includes(q) ||
          l.posterName.toLowerCase().includes(q)
      );
    }

    // Sort active newest first
    return result.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  getListingById(id: string): MarketplaceListing | undefined {
    const listing = this.db.listings.find((l) => l.id === id);
    if (listing) {
      listing.viewsCount = (listing.viewsCount || 0) + 1;
    }
    return listing;
  }

  createListing(listing: Omit<MarketplaceListing, 'id' | 'createdAt' | 'viewsCount' | 'inquiriesCount'>): MarketplaceListing {
    const newListing: MarketplaceListing = {
      ...listing,
      id: `list-${Date.now()}`,
      viewsCount: 1,
      inquiriesCount: 0,
      createdAt: new Date().toISOString(),
    };
    this.db.listings.unshift(newListing);
    this.persist();
    return newListing;
  }

  updateListingStatus(id: string, status: MarketplaceListing['status']): MarketplaceListing | undefined {
    const listing = this.db.listings.find((l) => l.id === id);
    if (listing) {
      listing.status = status;
      this.persist();
    }
    return listing;
  }

  deleteListing(id: string): boolean {
    const initialLen = this.db.listings.length;
    this.db.listings = this.db.listings.filter((l) => l.id !== id);
    const deleted = this.db.listings.length < initialLen;
    if (deleted) this.persist();
    return deleted;
  }

  // --- Inquiries & Buyer-Seller Chats ---
  getInquiries(userId?: string): InquiryMessage[] {
    if (userId) {
      return this.db.inquiries.filter((i) => i.senderId === userId || i.receiverId === userId);
    }
    return this.db.inquiries.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
  }

  createInquiry(inquiry: Omit<InquiryMessage, 'id' | 'createdAt' | 'status'>): InquiryMessage {
    const newInquiry: InquiryMessage = {
      ...inquiry,
      id: `inq-${Date.now()}`,
      status: 'pending',
      createdAt: new Date().toISOString(),
    };
    this.db.inquiries.unshift(newInquiry);

    // Increment listing inquiry count
    const listing = this.db.listings.find((l) => l.id === inquiry.listingId);
    if (listing) {
      listing.inquiriesCount = (listing.inquiriesCount || 0) + 1;
    }
    this.persist();

    return newInquiry;
  }

  updateInquiryStatus(id: string, status: InquiryMessage['status']): InquiryMessage | undefined {
    const inq = this.db.inquiries.find((i) => i.id === id);
    if (inq) {
      inq.status = status;
      this.persist();
    }
    return inq;
  }

  // --- Agro Stores (Maison du Paysan) ---
  getAgroStores(region?: string): AgroStore[] {
    if (region && region !== 'all') {
      return this.db.agroStores.filter((s) => s.region.toLowerCase().includes(region.toLowerCase()));
    }
    return this.db.agroStores;
  }

  // --- Chemicals ---
  getChemicals(category?: string): ChemicalTreatment[] {
    if (category && category !== 'all') {
      return this.db.chemicals.filter((c) => c.category.toLowerCase() === category.toLowerCase());
    }
    return this.db.chemicals;
  }

  // --- Disease Records ---
  getDiseaseRecords(farmerId?: string): DiseaseRecord[] {
    return farmerId ? this.db.diseaseRecords.filter((record) => record.farmerId === farmerId) : this.db.diseaseRecords;
  }

  saveDiseaseRecord(record: Omit<DiseaseRecord, 'id' | 'date'>): DiseaseRecord {
    const newRecord: DiseaseRecord = {
      ...record,
      id: `disrec-${Date.now()}`,
      date: new Date().toISOString(),
    };
    this.db.diseaseRecords.unshift(newRecord);
    this.persist();
    return newRecord;
  }
}

export const dbManager = new DatabaseManager();
