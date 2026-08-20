import {
  User,
  MarketplaceListing,
  InquiryMessage,
  AgroStore,
  ChemicalTreatment,
  DiseaseKnowledge,
  DiseaseDetectionResult,
  DiseaseRecord,
  WeatherRecord,
  Crop,
  Market,
  PlantKnowledge,
  FarmExpense,
  FarmSale,
  FarmAnalytics,
  MarketplaceOrder,
  OrderStatus,
  AppNotification,
  VoiceIntentResult,
} from '../types/index.js';

export const AUTH_TOKEN_STORAGE_KEY = 'farmguard_auth_token';

function authHeaders(headers?: HeadersInit): Headers {
  const result = new Headers(headers);
  const token = localStorage.getItem(AUTH_TOKEN_STORAGE_KEY);
  if (token) result.set('Authorization', `Bearer ${token}`);
  return result;
}

async function request(input: RequestInfo | URL, init: RequestInit = {}): Promise<Response> {
  const response = await globalThis.fetch(input, { ...init, headers: authHeaders(init.headers) });
  if (response.status === 401) localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
  return response;
}

// Keep all existing API calls authenticated through one small transport boundary.
const fetch = request;

export const api = {
  // --- Users & Profiles & Auth ---
  async getUsers(): Promise<{ users: User[] }> {
    const res = await fetch('/api/users');
    return res.json();
  },

  async registerUser(userData: {
    fullName: string;
    phoneNumber?: string;
    email?: string;
    password?: string;
    location?: string;
    region?: string;
    role: 'farmer' | 'buyer';
    farmerType?: string;
    businessName?: string;
    farmSize?: number;
    mainCrops?: string[];
    preferredLanguage?: 'en' | 'fr';
  }): Promise<{ user: User; message: string }> {
    const res = await fetch('/api/auth/register', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to register');
    }
    return res.json();
  },

  async loginUser(credentials: {
    identifier: string;
    password?: string;
    role?: 'farmer' | 'buyer';
  }): Promise<{ user: User; message: string }> {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to login');
    }
    return res.json();
  },

  async updateMyProfile(userData: Partial<User>): Promise<{ user: User }> {
    const res = await fetch('/api/users/me', {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userData),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.error || 'Failed to update profile');
    }
    return res.json();
  },

  // --- Voice Intent Routing Engine ---
  async extractVoiceIntent(
    query: string,
    userContext?: { role?: string; region?: string; name?: string }
  ): Promise<VoiceIntentResult> {
    const res = await fetch('/api/voice/intent', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ query, userContext }),
    });
    if (!res.ok) {
      throw new Error('Failed to process voice command');
    }
    return res.json();
  },

  // --- Plant Knowledge Encyclopedia ---
  async getPlants(category?: string, search?: string): Promise<{ plants: PlantKnowledge[] }> {
    const params = new URLSearchParams();
    if (category) params.append('category', category);
    if (search) params.append('search', search);
    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`/api/plants${query}`);
    return res.json();
  },

  async getPlantById(id: string): Promise<{ plant: PlantKnowledge }> {
    const res = await fetch(`/api/plants/${id}`);
    return res.json();
  },

  // --- Farm Management: Expenses, Sales & Financial Analytics ---
  async getFarmExpenses(farmerId?: string): Promise<{ expenses: FarmExpense[] }> {
    const url = farmerId ? `/api/farm/expenses?farmerId=${farmerId}` : '/api/farm/expenses';
    const res = await fetch(url);
    return res.json();
  },

  async createFarmExpense(
    expenseData: Partial<FarmExpense>
  ): Promise<{ expense: FarmExpense; message: string }> {
    const res = await fetch('/api/farm/expenses', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(expenseData),
    });
    if (!res.ok) throw new Error('Failed to save expense');
    return res.json();
  },

  async deleteFarmExpense(id: string): Promise<{ message: string }> {
    const res = await fetch(`/api/farm/expenses/${id}`, { method: 'DELETE' });
    return res.json();
  },

  async getFarmSales(farmerId?: string): Promise<{ sales: FarmSale[] }> {
    const url = farmerId ? `/api/farm/sales?farmerId=${farmerId}` : '/api/farm/sales';
    const res = await fetch(url);
    return res.json();
  },

  async createFarmSale(
    saleData: Partial<FarmSale>
  ): Promise<{ sale: FarmSale; message: string }> {
    const res = await fetch('/api/farm/sales', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(saleData),
    });
    if (!res.ok) throw new Error('Failed to save farm sale');
    return res.json();
  },

  async deleteFarmSale(id: string): Promise<{ message: string }> {
    const res = await fetch(`/api/farm/sales/${id}`, { method: 'DELETE' });
    return res.json();
  },

  async getFarmAnalytics(farmerId?: string): Promise<{ analytics: FarmAnalytics }> {
    const url = farmerId ? `/api/farm/analytics?farmerId=${farmerId}` : '/api/farm/analytics';
    const res = await fetch(url);
    return res.json();
  },

  // --- Farmers Marketplace Listings ---
  async getMarketplaceListings(filters?: {
    type?: string;
    category?: string;
    region?: string;
    search?: string;
  }): Promise<{ listings: MarketplaceListing[]; count: number }> {
    const params = new URLSearchParams();
    if (filters?.type) params.append('type', filters.type);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.region) params.append('region', filters.region);
    if (filters?.search) params.append('search', filters.search);

    const query = params.toString() ? `?${params.toString()}` : '';
    const res = await fetch(`/api/marketplace/listings${query}`);
    return res.json();
  },

  async getListingById(id: string): Promise<{ listing: MarketplaceListing }> {
    const res = await fetch(`/api/marketplace/listings/${id}`);
    return res.json();
  },

  async createListing(
    listingData: Partial<MarketplaceListing>
  ): Promise<{ listing: MarketplaceListing; message: string }> {
    const res = await fetch('/api/marketplace/listings', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(listingData),
    });
    return res.json();
  },

  async updateListingStatus(
    id: string,
    status: MarketplaceListing['status']
  ): Promise<{ listing: MarketplaceListing }> {
    const res = await fetch(`/api/marketplace/listings/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    return res.json();
  },

  async deleteListing(id: string): Promise<{ message: string }> {
    const res = await fetch(`/api/marketplace/listings/${id}`, {
      method: 'DELETE',
    });
    return res.json();
  },

  // --- Orders & Tracking ---
  async getOrders(userId?: string): Promise<{ orders: MarketplaceOrder[] }> {
    const url = userId ? `/api/orders?userId=${userId}` : '/api/orders';
    const res = await fetch(url);
    return res.json();
  },

  async createOrder(orderData: Partial<MarketplaceOrder>): Promise<{ order: MarketplaceOrder; message: string }> {
    const res = await fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(orderData),
    });
    if (!res.ok) throw new Error('Failed to create order');
    return res.json();
  },

  async updateOrderStatus(id: string, status: OrderStatus): Promise<{ order: MarketplaceOrder; message: string }> {
    const res = await fetch(`/api/orders/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    return res.json();
  },

  async reviewOrder(id: string, rating: number, comment: string): Promise<{ order: MarketplaceOrder; message: string }> {
    const res = await fetch(`/api/orders/${id}/review`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ rating, comment }),
    });
    return res.json();
  },

  // --- Notifications Center ---
  async getNotifications(userId?: string): Promise<{ notifications: AppNotification[] }> {
    const url = userId ? `/api/notifications?userId=${userId}` : '/api/notifications';
    const res = await fetch(url);
    return res.json();
  },

  async markNotificationRead(id: string): Promise<{ success: boolean }> {
    const res = await fetch(`/api/notifications/${id}/read`, { method: 'PATCH' });
    return res.json();
  },

  async markAllNotificationsRead(userId?: string): Promise<{ success: boolean }> {
    const res = await fetch('/api/notifications/read-all', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ userId }),
    });
    return res.json();
  },

  // --- Inquiries & Buyer-Seller Negotiations ---
  async getInquiries(userId?: string): Promise<{ inquiries: InquiryMessage[] }> {
    const url = userId ? `/api/marketplace/inquiries?userId=${userId}` : '/api/marketplace/inquiries';
    const res = await fetch(url);
    return res.json();
  },

  async createInquiry(
    inquiryData: Partial<InquiryMessage>
  ): Promise<{ inquiry: InquiryMessage; message: string }> {
    const res = await fetch('/api/marketplace/inquiries', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(inquiryData),
    });
    return res.json();
  },

  async updateInquiryStatus(
    id: string,
    status: InquiryMessage['status']
  ): Promise<{ inquiry: InquiryMessage }> {
    const res = await fetch(`/api/marketplace/inquiries/${id}/status`, {
      method: 'PATCH',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status }),
    });
    return res.json();
  },

  // --- Cameroon Agrochemical Stores & Products ---
  async getAgroStores(region?: string): Promise<{ stores: AgroStore[] }> {
    const url = region ? `/api/agro-stores?region=${encodeURIComponent(region)}` : '/api/agro-stores';
    const res = await fetch(url);
    return res.json();
  },

  async getChemicals(category?: string): Promise<{ chemicals: ChemicalTreatment[] }> {
    const url = category ? `/api/chemicals?category=${encodeURIComponent(category)}` : '/api/chemicals';
    const res = await fetch(url);
    return res.json();
  },

  // --- Crop Doctor (Plant Disease Detection & Remedies) ---
  async getDiseaseKnowledgeBase(): Promise<{ diseases: DiseaseKnowledge[] }> {
    const res = await fetch('/api/crop-doctor/diseases');
    return res.json();
  },

  async diagnoseCropImage(
    imageBase64: string,
    mimeType: string = 'image/jpeg',
    cropHint?: string,
    region?: string
  ): Promise<DiseaseDetectionResult> {
    const res = await fetch('/api/crop-doctor/diagnose', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ imageBase64, mimeType, cropHint, region }),
    });
    if (!res.ok) {
      throw new Error(`Diagnosis failed: ${res.statusText}`);
    }
    return res.json();
  },

  async getDiseaseRecords(): Promise<{ records: DiseaseRecord[] }> {
    const res = await fetch('/api/crop-doctor/records');
    return res.json();
  },

  async saveDiseaseRecord(
    record: Partial<DiseaseRecord>
  ): Promise<{ record: DiseaseRecord; message: string }> {
    const res = await fetch('/api/crop-doctor/records', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(record),
    });
    return res.json();
  },

  // --- AI Farm & Market Assistant ---
  async askAIAssistant(
    message: string,
    userContext?: { location?: string; region?: string; role?: string }
  ): Promise<{ text: string; suggestedPrompts?: string[] }> {
    const res = await fetch('/api/ai/assistant', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ message, userContext }),
    });
    return res.json();
  },

  // --- Weather & Metadata ---
  async getWeather(region: string = 'North West'): Promise<{ weather: WeatherRecord; availableRegions: string[] }> {
    const res = await fetch(`/api/weather?region=${encodeURIComponent(region)}`);
    return res.json();
  },

  async getCrops(): Promise<{ crops: Crop[] }> {
    const res = await fetch('/api/crops');
    return res.json();
  },

  async getMarkets(): Promise<{ markets: Market[] }> {
    const res = await fetch('/api/markets');
    return res.json();
  },
};
