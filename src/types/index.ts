export type Language = 'en' | 'fr';

export type UserRole = 'farmer' | 'buyer' | 'wholesaler' | 'cooperative' | 'agro_dealer' | 'admin';

export interface User {
  id: string;
  fullName: string;
  phoneNumber: string;
  email: string;
  preferredLanguage: Language;
  location: string;
  region: string;
  role: UserRole;
  farmerType?: string;
  businessName?: string;
  farmSize?: number;
  farmSizeUnit?: 'hectares' | 'acres' | 'm2';
  mainCrops?: string[];
  farmingExperienceYears?: number;
  profilePictureUrl?: string;
  canBuy?: boolean;
  canSell?: boolean;
  createdAt: string;
}

export interface Farm {
  id: string;
  farmerId: string;
  farmName: string;
  location: string;
  region: string;
  division: string;
  village: string;
  farmSize: number;
  farmSizeUnit: 'hectares' | 'acres' | 'm2';
  soilType: string;
  mainCrops?: string[];
  createdAt: string;
}

export type CropCategory =
  | 'Cereals'
  | 'Tubers & Roots'
  | 'Vegetables'
  | 'Legumes'
  | 'Cash Crops'
  | 'Fruits'
  | 'Agro Inputs'
  | 'Seeds'
  | 'Livestock';

export interface Crop {
  id: string;
  name: string;
  nameFr: string;
  scientificName: string;
  category: CropCategory;
  description: string;
  growingPeriodDays: number;
  commonDiseases: string[];
  optimalSoil: string;
  optimalTemp: string;
  waterRequirement: string;
}

export interface PlantKnowledge {
  id: string;
  name: string;
  nameFr: string;
  scientificName: string;
  family: string;
  category: CropCategory;
  description: string;
  descriptionFr?: string;
  agriculturalImportance: string;
  commonUses: string[];
  nutritionalValue: string;
  cultivationTips: string[];
  harvestingGuidelines: string;
  commonDiseases: string[];
  traditionalUses?: string;
  medicalDisclaimer?: string;
  imageUrl: string;
  originCameroonRegion?: string;
}

export type ListingType = 'sell' | 'buy'; // 'sell' = Produce for sale, 'buy' = Wanted to buy request

export type ListingCategory =
  | 'Tubers & Roots'
  | 'Vegetables'
  | 'Cereals & Grains'
  | 'Cash Crops & Fruits'
  | 'Legumes'
  | 'Seeds & Seedlings'
  | 'Fertilizer & Chemicals'
  | 'Tools & Equipment'
  | 'Livestock & Poultry';

export interface MarketplaceListing {
  id: string;
  type: ListingType; // 'sell' or 'buy'
  title: string;
  titleFr?: string;
  cropName: string;
  category: ListingCategory;
  priceFcfa: number;
  priceUnit: 'kg' | 'bag (50kg)' | 'bag (100kg)' | 'crate' | 'bunch' | 'bucket' | 'piece' | 'ton' | 'liter' | 'sachet';
  quantity: number;
  minOrderQuantity?: number;
  description: string;
  imageUrl: string;
  region: string; // Cameroon region: 'North West', 'West', 'Littoral', 'Centre', 'South West', etc.
  townOrMarket: string; // e.g. 'Santa Market', 'Foumbot', 'Sandaga Douala', 'Mokolo Yaoundé'
  posterId: string;
  posterName: string;
  posterRole: 'Farmer' | 'Wholesaler' | 'Buyam-Sellam' | 'Cooperative' | 'Agro-Dealer' | 'Consumer' | 'Restaurant / Processor';
  phoneNumber: string;
  whatsappNumber?: string;
  qualityGrade?: 'Grade A (Export / Premium)' | 'Standard Fresh' | 'Wholesale Batch' | 'Organic Certified';
  deliveryOptions?: string;
  status: 'active' | 'negotiating' | 'completed';
  viewsCount?: number;
  inquiriesCount?: number;
  createdAt: string;
}

export type OrderStatus =
  | 'PENDING'
  | 'CONFIRMED'
  | 'PROCESSING'
  | 'READY'
  | 'COMPLETED'
  | 'CANCELLED'
  | 'pending'
  | 'confirmed'
  | 'shipped'
  | 'delivered'
  | 'cancelled';

export type DeliveryOption = 'Seller Delivery' | 'Buyer Farm Pickup' | 'Public Market Pickup' | 'Transporter Hub';

export interface MarketplaceOrder {
  id: string;
  listingId: string;
  listingTitle: string;
  listingImageUrl?: string;
  cropName?: string;
  buyerId: string;
  buyerName: string;
  buyerPhone: string;
  buyerLocation: string;
  deliveryAddress?: string;
  sellerId: string;
  sellerName: string;
  sellerPhone: string;
  quantity: number;
  unit: string;
  unitPriceFcfa: number;
  totalPriceFcfa: number;
  deliveryOption: DeliveryOption;
  orderStatus: OrderStatus;
  paymentMethod?: string;
  notes?: string;
  reviewRating?: number;
  reviewComment?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InquiryMessage {
  id: string;
  listingId: string;
  listingTitle: string;
  senderId: string;
  senderName: string;
  senderPhone: string;
  senderRole: string;
  receiverId: string;
  receiverName: string;
  offeredPriceFcfa?: number;
  requestedQuantity?: number;
  messageText: string;
  status: 'pending' | 'accepted' | 'declined' | 'replied';
  createdAt: string;
}

export type ExpenseCategory =
  | 'Seeds & Seedlings'
  | 'Fertilizer'
  | 'Pesticides & Agrochemicals'
  | 'Labour & Farm Hands'
  | 'Transportation & Logistics'
  | 'Tools & Equipment'
  | 'Land Lease & Water'
  | 'Other';

export type FarmExpenseCategory = ExpenseCategory;

export interface FarmExpense {
  id: string;
  farmerId: string;
  farmId?: string;
  category: ExpenseCategory;
  amountFcfa: number;
  date: string;
  description: string;
  paymentMethod?: string;
  receiptUrl?: string;
  createdAt: string;
}

export interface FarmSale {
  id: string;
  farmerId: string;
  farmId?: string;
  cropName: string;
  quantity: number;
  unit: string;
  pricePerUnitFcfa: number;
  unitPriceFcfa?: number;
  totalAmountFcfa: number;
  buyerName: string;
  buyerPhone?: string;
  buyerContact?: string;
  date: string;
  paymentMethod?: string;
  paymentStatus?: string;
  marketLocation?: string;
  notes?: string;
  createdAt: string;
}

export interface FarmAnalytics {
  totalSalesFcfa: number;
  totalExpensesFcfa: number;
  netBalanceFcfa: number;
  monthlySalesFcfa: number;
  monthlyExpensesFcfa: number;
  monthlyBalanceFcfa: number;
  topExpenseCategories: { category: string; amountFcfa: number; percentage: number }[];
  topSellingCrops: { cropName: string; totalRevenueFcfa: number; totalQuantity: number; unit: string }[];
  salesCount: number;
  expensesCount: number;
}

export interface AgriculturalExpert {
  id: string;
  name?: string;
  fullName?: string;
  title: string; // e.g. "Senior Agronomist / Plant Pathologist"
  titleFr?: string;
  organization?: string;
  institution?: string; // e.g. "MINADER Delegation Bamenda", "IRAD Ekona / Bambui", "Faculty of Agronomy Dschang"
  specialties?: string[];
  specialization?: string[];
  experienceYears?: number;
  region: string;
  location?: string;
  phone?: string;
  phoneNumber?: string;
  whatsappNumber?: string;
  email?: string;
  rating?: number;
  consultationsCount?: number;
  avatarUrl?: string;
  isAvailable?: boolean;
  verifiedBadge?: boolean;
}

export interface ExpertRequest {
  id: string;
  farmerId: string;
  farmerName: string;
  farmerPhone: string;
  farmerLocation: string;
  expertId?: string;
  expertName?: string;
  crop: string;
  issueSummary: string;
  imageUrl?: string;
  aiDiagnosisSummary?: string;
  status: 'submitted' | 'reviewed' | 'resolved' | 'pending' | 'completed';
  expertResponse?: string;
  prescribedTreatment?: string;
  createdAt: string;
  repliedAt?: string;
}

export interface AppNotification {
  id: string;
  userId: string;
  type:
    | 'order'
    | 'expert_reply'
    | 'price_alert'
    | 'disease_warning'
    | 'disease_alert'
    | 'farm_reminder'
    | 'inquiry'
    | 'order_update'
    | 'weather_warning';
  title: string;
  titleFr?: string;
  message: string;
  messageFr?: string;
  actionUrl?: string;
  linkTab?: string;
  isRead: boolean;
  createdAt: string;
}

export interface ChemicalTreatment {
  id: string;
  commercialName: string;
  activeIngredient: string;
  category: 'Fungicide' | 'Insecticide' | 'Bactericide' | 'Bio-Pesticide' | 'Foliar Fertilizer';
  targetDiseases: string[];
  targetCrops: string[];
  dosageStandard: string; // e.g. "50g per 15L knapsack sprayer (water)"
  applicationMethod: string;
  priceRangeFcfa: string; // e.g. "2,500 - 3,500 FCFA / 250g"
  preHarvestIntervalDays: number; // PHI
  safetyWarnings: string;
  cameroonRegistration: string; // e.g. "MINADER Registered No. CP/2022/..."
  recommendedStores: string[]; // store IDs
}

export interface AgroStore {
  id: string;
  name: string;
  storeType: 'Maison du Paysan' | 'Agro-Chemical Depot' | 'Cooperative Store' | 'Seed & Input Center';
  region: string;
  division: string;
  town: string;
  quarter: string;
  address: string;
  phoneNumber: string;
  whatsappNumber: string;
  rating: number;
  openHours: string;
  stockedChemicals: string[];
  distanceKmEstimated?: number;
  isVerified: boolean;
}

export interface DiseaseKnowledge {
  id: string;
  diseaseName: string;
  diseaseNameFr: string;
  crop: string;
  scientificName: string;
  symptoms: string[];
  causes: string;
  favorableConditions: string;
  prevention: string[];
  management: string[];
  severityLevel: 'Low' | 'Medium' | 'High' | 'Critical';
  referenceSource: string;
  sampleImageUrl?: string;
  availableChemicalsCameroon?: ChemicalTreatment[];
  nearestStores?: AgroStore[];
}

export interface DiseaseDetectionResult {
  isAgriculturalCrop?: boolean; // true if the image is a plant/crop/agricultural produce, false if non-agricultural
  detectedObjectType?: string; // e.g. "Crop Leaf", "Motor Vehicle", "Human Face", "Electronic Device"
  nonAgriculturalReason?: string; // English explanation if not an agricultural crop
  nonAgriculturalReasonFr?: string; // French explanation if not an agricultural crop
  cropDetected: string;
  diseaseDetected: string;
  diseaseNameFr?: string;
  confidence: number; // 0 - 100%
  severity: 'Healthy' | 'Low' | 'Medium' | 'High' | 'Critical';
  possibleSymptoms: string[];
  recommendedActions: string[];
  possibleSolution?: string;
  farmerSummary?: string;
  preventiveMeasures: string[];
  organicRemedies: string[];
  cameroonChemicals: ChemicalTreatment[];
  nearestStores: AgroStore[];
  scientificName?: string;
  favorableWeather?: string;
  disclaimer: string;
  isHealthy: boolean;
}

export interface DiseaseRecord {
  id: string;
  farmerId: string;
  farmId?: string;
  crop: string;
  imageUrl?: string;
  predictedDisease: string;
  confidence: number;
  severity: 'Healthy' | 'Low' | 'Medium' | 'High' | 'Critical';
  symptoms: string[];
  recommendation: string;
  chemicalsRecommended?: string[];
  nearestStoreRecommended?: string;
  date: string;
  notes?: string;
}

export interface Market {
  id: string;
  name: string;
  region: string;
  division: string;
  latitude: number;
  longitude: number;
  marketType: 'Wholesale' | 'Retail' | 'Assembly' | 'Border';
  distanceKmFromCenter?: number;
}

export interface WeatherRecord {
  location: string;
  region: string;
  date: string;
  temperatureC: number;
  tempMinC: number;
  tempMaxC: number;
  rainfallMm: number;
  rainProbabilityPct: number;
  humidityPct: number;
  windKmh: number;
  weatherCondition: string;
  agroRiskAlert?: {
    level: 'info' | 'warning' | 'critical';
    title: string;
    description: string;
    actionableAdvice: string;
  };
}

export interface AIRecommendation {
  id: string;
  category: 'crop_health' | 'market_opportunity' | 'weather_alert' | 'general';
  priority: 'low' | 'medium' | 'high' | 'urgent';
  title: string;
  recommendation: string;
  reasoning: string;
  applicableCrop?: string;
  region?: string;
  actionableStep: string;
  date: string;
}

export interface ChatMessage {
  id: string;
  sender: 'user' | 'assistant';
  text: string;
  timestamp: string;
  audioUrl?: string;
  suggestedPrompts?: string[];
}

export type VoiceIntentType =
  | 'PLANT_DIAGNOSIS'
  | 'PLANT_IDENTIFICATION'
  | 'PLANT_INFORMATION'
  | 'AGRICULTURAL_ADVICE'
  | 'MARKET_SEARCH'
  | 'CREATE_LISTING'
  | 'BUY_PRODUCT'
  | 'FARM_EXPENSE'
  | 'FARM_SALE'
  | 'VIEW_ANALYTICS'
  | 'CONTACT_EXPERT'
  | 'PROFILE_UPDATE'
  | 'GENERAL_ASSISTANCE';

export interface VoiceIntentResult {
  intent: VoiceIntentType;
  confidence: number;
  extractedData?: Record<string, any>;
  responseText: string;
  actionTab?: string;
  actionModal?: string;
}

