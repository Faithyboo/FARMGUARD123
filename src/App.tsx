import React, { useState, useEffect } from 'react';
import {
  User,
  MarketplaceListing,
  InquiryMessage,
  DiseaseDetectionResult,
  DiseaseRecord,
  Language,
  AppNotification,
} from './types/index.js';
import { api } from './services/api.js';
import { AUTH_TOKEN_STORAGE_KEY } from './services/api.js';
import { offlineStorage } from './services/storage.js';
import { Header } from './components/Header.js';
import { Navigation } from './components/Navigation.js';
import { MarketplaceScreen } from './components/MarketplaceScreen.js';
import { DiseaseDetectionScreen } from './components/DiseaseDetectionScreen.js';
import { OrdersScreen } from './components/OrdersScreen.js';
import { NotificationsScreen } from './components/NotificationsScreen.js';
import { ProfileScreen } from './components/ProfileScreen.js';
import { InquiriesScreen } from './components/InquiriesScreen.js';
import { FarmManagementScreen } from './components/FarmManagementScreen.js';
import { AuthScreen } from './components/AuthScreen.js';
import { VoiceAssistantModal } from './components/VoiceAssistantModal.js';
import { Stethoscope, Lock, Tractor, ShoppingCart } from 'lucide-react';

const SESSION_STORAGE_KEY = 'farmguard_auth_user_v2';

export function App() {
  const [lang, setLang] = useState<Language>('en');
  const [activeTab, setActiveTab] = useState<string>('marketplace');
  const [isPostModalOpen, setIsPostModalOpen] = useState<boolean>(false);
  const [isVoiceModalOpen, setIsVoiceModalOpen] = useState<boolean>(false);

  // Intent deep-linking state
  const [targetModalAction, setTargetModalAction] = useState<string | null>(null);
  const [targetExtraData, setTargetExtraData] = useState<any>(null);

  // Authentication State - Only authenticate if a valid session exists in storage
  const [isAuthenticated, setIsAuthenticated] = useState<boolean>(() => {
    try {
      const stored = localStorage.getItem(SESSION_STORAGE_KEY);
      return Boolean(stored && stored !== 'null' && stored !== 'undefined' && localStorage.getItem(AUTH_TOKEN_STORAGE_KEY));
    } catch {
      return false;
    }
  });

  const [currentUser, setCurrentUser] = useState<User | null>(() => {
    try {
      const stored = localStorage.getItem(SESSION_STORAGE_KEY);
      if (stored && stored !== 'null' && stored !== 'undefined') {
        return JSON.parse(stored);
      }
      return null;
    } catch {
      return null;
    }
  });

  // State data
  const [usersList, setUsersList] = useState<User[]>([]);
  const [listings, setListings] = useState<MarketplaceListing[]>([]);
  const [inquiries, setInquiries] = useState<InquiryMessage[]>([]);
  const [diseaseRecords, setDiseaseRecords] = useState<DiseaseRecord[]>([]);
  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isOnline, setIsOnline] = useState(() => navigator.onLine);

  const isFarmer = currentUser?.role?.toLowerCase() === 'farmer';

  useEffect(() => {
    loadAppData();
  }, [isAuthenticated]);

  useEffect(() => {
    const updateConnection = () => setIsOnline(navigator.onLine);
    window.addEventListener('online', updateConnection);
    window.addEventListener('offline', updateConnection);
    return () => {
      window.removeEventListener('online', updateConnection);
      window.removeEventListener('offline', updateConnection);
    };
  }, []);

  const loadAppData = async () => {
    try {
      setIsLoading(true);

      // Check saved local session
      let savedUser: User | null = null;
      try {
        const raw = localStorage.getItem(SESSION_STORAGE_KEY);
      if (raw && raw !== 'null' && raw !== 'undefined' && localStorage.getItem(AUTH_TOKEN_STORAGE_KEY)) {
          savedUser = JSON.parse(raw);
        }
      } catch (e) {
        console.error('Failed to parse local session', e);
      }

      if (!savedUser) {
        setIsAuthenticated(false);
        setCurrentUser(null);
        setIsLoading(false);
        return;
      }

      const cachedListings = offlineStorage.getCached<MarketplaceListing[]>('listings');
      if (cachedListings) setListings(cachedListings);
      const [listingsRes, inquiriesRes, usersRes, diseaseRecsRes, notifsRes] = await Promise.all([
        api.getMarketplaceListings(),
        api.getInquiries(savedUser.id),
        api.getUsers(),
        api.getDiseaseRecords(),
        api.getNotifications(savedUser.id),
      ]);

      if (listingsRes?.listings) {
        setListings(listingsRes.listings);
        offlineStorage.cache('listings', listingsRes.listings);
      }
      if (inquiriesRes?.inquiries) setInquiries(inquiriesRes.inquiries);
      if (notifsRes?.notifications) setNotifications(notifsRes.notifications);

      if (usersRes?.users && usersRes.users.length > 0) {
        setUsersList(usersRes.users);
        const match = usersRes.users.find((u) => u.id === savedUser?.id);
        setCurrentUser(match || savedUser);
        setIsAuthenticated(true);
      } else {
        setCurrentUser(savedUser);
        setIsAuthenticated(true);
      }

      if (diseaseRecsRes?.records) setDiseaseRecords(diseaseRecsRes.records);
    } catch (err) {
      console.error('Error loading FarmGuard data:', err);
    } finally {
      setIsLoading(false);
    }
  };

  const syncOfflineQueue = async () => {
    if (!navigator.onLine) return;
    for (const item of offlineStorage.getQueue()) {
      try {
        if (item.action === 'create_listing') await api.createListing(item.payload);
        if (item.action === 'create_inquiry') await api.createInquiry(item.payload);
        if (item.action === 'create_expense') await api.createFarmExpense(item.payload);
        if (item.action === 'create_sale') await api.createFarmSale(item.payload);
        if (item.action === 'save_disease') await api.saveDiseaseRecord(item.payload);
        offlineStorage.removeQueueItem(item.id);
      } catch {
        break;
      }
    }
    loadAppData();
  };

  useEffect(() => {
    if (isAuthenticated && isOnline) void syncOfflineQueue();
  }, [isAuthenticated, isOnline]);

  // Handle Switch User (Farmer vs Buyer)
  const handleSwitchUser = (newUser: User) => {
    setCurrentUser(newUser);
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(newUser));
    } catch (e) {
      console.error(e);
    }

    const newIsFarmer = newUser.role?.toLowerCase() === 'farmer';
    if (!newIsFarmer && activeTab === 'cropDoctor') {
      setActiveTab('marketplace');
    }
  };

  const handleSwitchUserDemo = (role: 'farmer' | 'buyer') => {
    const match = usersList.find((u) => u.role?.toLowerCase() === role);
    if (match) {
      handleSwitchUser(match);
    } else {
      if (role === 'farmer') {
        handleSwitchUser({
          id: 'usr-farmer-tanyi',
          fullName: 'Tanyi Emmanuel',
          phoneNumber: '+237 677 89 45 12',
          email: 'tanyi.farmer@farmguard.cm',
          preferredLanguage: 'en',
          location: 'Santa',
          region: 'North West',
          role: 'farmer',
          farmerType: 'Highland Potato & Maize Farmer',
          businessName: 'Santa Green Valley Farms',
          createdAt: '2026-01-15T08:00:00Z',
        });
      } else {
        handleSwitchUser({
          id: 'usr-buyer-grace',
          fullName: 'Mama Grace Wholesale',
          phoneNumber: '+237 699 12 34 56',
          email: 'mama.grace@sandagamarket.cm',
          preferredLanguage: 'en',
          location: 'Sandaga Market, Douala',
          region: 'Littoral',
          role: 'buyer',
          businessName: 'Grace Food Commodities Douala',
          createdAt: '2026-01-20T10:00:00Z',
        });
      }
    }
  };

  // Handle Login Success
  const handleLoginSuccess = (user: User) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    } catch (e) {
      console.error(e);
    }

    setUsersList((prev) => {
      const exists = prev.some((u) => u.id === user.id);
      return exists ? prev : [user, ...prev];
    });

    if (user.role?.toLowerCase() === 'buyer' && activeTab === 'cropDoctor') {
      setActiveTab('marketplace');
    }
  };

  // Handle Register Success
  const handleRegisterSuccess = (user: User) => {
    setCurrentUser(user);
    setIsAuthenticated(true);
    try {
      localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(user));
    } catch (e) {
      console.error(e);
    }

    setUsersList((prev) => [user, ...prev.filter((u) => u.id !== user.id)]);
    setActiveTab('marketplace');
  };

  // Handle Logout
  const handleLogout = () => {
    setIsAuthenticated(false);
    setCurrentUser(null);
    try {
      localStorage.removeItem(SESSION_STORAGE_KEY);
      localStorage.removeItem(AUTH_TOKEN_STORAGE_KEY);
    } catch (e) {
      console.error(e);
    }
  };

  // Handle Post New Listing
  const handlePostListing = async (newListingData: Partial<MarketplaceListing>) => {
    if (!currentUser) return;
    try {
      const res = await api.createListing({
        ...newListingData,
        posterId: currentUser.id,
        posterName: currentUser.fullName,
        phoneNumber: currentUser.phoneNumber,
        region: newListingData.region || currentUser.region,
      });
      if (res?.listing) {
        setListings((prev) => [res.listing, ...(prev || [])]);
      }
    } catch (err) {
      offlineStorage.enqueue('create_listing', newListingData);
      setListings((prev) => [{ ...newListingData, id: `offline-${Date.now()}`, status: 'active', createdAt: new Date().toISOString() } as MarketplaceListing, ...prev]);
      console.error('Failed to post listing:', err);
    }
  };

  // Handle Send Offer / Inquiry
  const handleSendInquiry = async (inquiryData: {
    listingId: string;
    listingTitle: string;
    receiverId: string;
    receiverName: string;
    offeredPriceFcfa?: number;
    requestedQuantity?: number;
    messageText: string;
  }) => {
    if (!currentUser) return;
    try {
      const res = await api.createInquiry({
        ...inquiryData,
        senderId: currentUser.id,
        senderName: currentUser.fullName,
        senderPhone: currentUser.phoneNumber,
        senderRole: currentUser.role === 'farmer' ? 'Farmer' : 'Wholesaler',
      });
      if (res?.inquiry) {
        setInquiries((prev) => [res.inquiry, ...(prev || [])]);
      }
    } catch (err) {
      offlineStorage.enqueue('create_inquiry', inquiryData);
      console.error('Failed to send inquiry:', err);
    }
  };

  // Handle Update Inquiry Status
  const handleUpdateInquiryStatus = async (id: string, status: InquiryMessage['status']) => {
    try {
      const res = await api.updateInquiryStatus(id, status);
      if (res?.inquiry) {
        setInquiries((prev) => (prev || []).map((inq) => (inq.id === id ? res.inquiry : inq)));
      }
    } catch (err) {
      console.error('Failed to update inquiry status:', err);
    }
  };

  // Handle Crop Doctor Diagnosis
  const handleDiagnoseCrop = async (
    imageBase64: string,
    cropHint?: string,
    region?: string
  ): Promise<DiseaseDetectionResult> => {
    const result = await api.diagnoseCropImage(
      imageBase64,
      'image/jpeg',
      cropHint,
      region || currentUser?.region || 'North West'
    );
    return result;
  };

  // Handle Save Disease Record
  const handleSaveDiseaseRecord = async (record: Partial<DiseaseRecord>) => {
    if (!currentUser) return;
    try {
      const res = await api.saveDiseaseRecord({
        ...record,
        farmerId: currentUser.id,
      });
      if (res?.record) {
        setDiseaseRecords((prev) => [res.record, ...(prev || [])]);
      }
    } catch (err) {
      offlineStorage.enqueue('save_disease', record);
      console.error('Failed to save disease record:', err);
    }
  };

  // Voice Intent Navigation Handler
  const handleVoiceNavigate = (tab: string, modalAction?: string, extraData?: any) => {
    setTargetModalAction(modalAction || null);
    setTargetExtraData(extraData || null);
    setActiveTab(tab);

    if (modalAction === 'post_harvest' || modalAction === 'post_buy_request') {
      setIsPostModalOpen(true);
    }
  };

  // Render Login / Registration Screen if not authenticated
  if (!isAuthenticated || !currentUser) {
    return (
      <AuthScreen
        onLoginSuccess={handleLoginSuccess}
        onRegisterSuccess={handleRegisterSuccess}
        lang={lang}
        onToggleLang={() => setLang(lang === 'en' ? 'fr' : 'en')}
        demoUsers={usersList}
      />
    );
  }

  const unreadInquiriesCount = (inquiries || []).filter(
    (i) => i.receiverId === currentUser.id && i.status === 'pending'
  ).length;

  const unreadNotificationsCount = (notifications || []).filter((n) => !n.isRead).length;

  return (
    <div id="app-root-container" className="min-h-screen bg-linear-to-b from-emerald-50 via-white to-amber-50 text-slate-900 flex flex-col font-sans selection:bg-amber-300 selection:text-emerald-950">
      {/* Top Header */}
      <Header
        user={currentUser}
        onLogout={handleLogout}
        lang={lang}
        onToggleLang={() => setLang(lang === 'en' ? 'fr' : 'en')}
        unreadInquiriesCount={unreadInquiriesCount}
        unreadNotificationsCount={unreadNotificationsCount}
        onNavigateTab={(tab) => setActiveTab(tab)}
      />

      {/* Main Content Area */}
      <main className="flex-1 max-w-5xl w-full mx-auto p-3 sm:p-5">
        {!isOnline && (
          <div role="status" className="mb-3 rounded-xl bg-amber-100 border border-amber-300 px-3 py-2 text-xs font-semibold text-amber-900">
            {lang === 'en' ? 'Offline mode: saved content is available and new actions will sync when you reconnect.' : 'Mode hors ligne : les actions seront synchronisées à votre reconnexion.'}
          </div>
        )}
        {isLoading ? (
          <div className="flex flex-col items-center justify-center min-h-[400px] space-y-3">
            <div className="w-10 h-10 border-3 border-emerald-500 border-t-transparent rounded-full animate-spin"></div>
            <p className="text-xs font-semibold text-slate-400">
              {lang === 'en' ? 'Connecting to FarmGuard Marketplace...' : 'Connexion au Marché FarmGuard...'}
            </p>
          </div>
        ) : (
          <>
            {/* 1. Farmers & Wholesale Marketplace */}
            {activeTab === 'marketplace' && (
              <MarketplaceScreen
                language={lang}
                currentUser={currentUser}
                listings={listings}
                onPostListing={handlePostListing}
                onSendInquiry={handleSendInquiry}
                isPostModalOpen={isPostModalOpen}
                setIsPostModalOpen={setIsPostModalOpen}
                onOpenCropDoctor={() => setActiveTab('cropDoctor')}
              />
            )}

            {/* 2. Crop Doctor: AI Diagnostics & Plant Pathology */}
            {activeTab === 'cropDoctor' && (
              isFarmer ? (
                <DiseaseDetectionScreen
                  onDiagnose={handleDiagnoseCrop}
                  onSaveRecord={handleSaveDiseaseRecord}
                  savedRecords={diseaseRecords}
                  lang={lang}
                  userRegion={currentUser.region}
                />
              ) : (
                <div
                  id="crop-doctor-restricted-card"
                  className="bg-slate-800 rounded-2xl p-6 sm:p-8 max-w-md mx-auto shadow-lg border border-slate-700 text-center space-y-4 mt-8"
                >
                  <div className="w-14 h-14 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/30">
                    <Lock className="w-7 h-7" />
                  </div>

                  <div className="space-y-1.5">
                    <div className="inline-flex items-center gap-1 bg-amber-500/10 text-amber-300 text-xs font-bold px-2.5 py-0.5 rounded-full border border-amber-500/30">
                      <Stethoscope className="w-3.5 h-3.5" />
                      <span>{lang === 'en' ? 'Farmer Exclusive Feature' : 'Réservé aux Agriculteurs'}</span>
                    </div>
                    <h2 className="text-lg font-bold text-white">
                      {lang === 'en' ? 'AI Crop Doctor is for Farmers Only' : 'Le Docteur Plante est Réservé aux Agriculteurs'}
                    </h2>
                    <p className="text-xs text-slate-400 leading-relaxed max-w-md mx-auto">
                      {lang === 'en'
                        ? `You are currently logged in as ${currentUser.fullName} in Buyer Mode. AI leaf disease diagnostics, knapsack chemical dosages, and fungicide guidelines are reserved for registered agricultural producers and farmers.`
                        : `Vous êtes actuellement connecté en tant que ${currentUser.fullName} en mode Acheteur. Le diagnostic des feuilles, les dosages de pesticides et de fongicides sont réservés aux producteurs.`}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-col sm:flex-row items-center justify-center gap-2.5">
                    <button
                      id="btn-restricted-switch-farmer"
                      onClick={() => handleSwitchUserDemo('farmer')}
                      className="w-full sm:w-auto px-4 py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-bold shadow-md transition-colors flex items-center justify-center gap-1.5"
                    >
                      <Tractor className="w-4 h-4" />
                      <span>{lang === 'en' ? 'Switch to Farmer Account' : 'Passer en Compte Agriculteur'}</span>
                    </button>

                    <button
                      id="btn-restricted-go-marketplace"
                      onClick={() => setActiveTab('marketplace')}
                      className="w-full sm:w-auto px-4 py-2.5 bg-slate-700 hover:bg-slate-600 text-slate-200 rounded-xl text-xs font-semibold transition-colors flex items-center justify-center gap-1"
                    >
                      <ShoppingCart className="w-4 h-4" />
                      <span>{lang === 'en' ? 'Go to Marketplace' : 'Aller au Marché'}</span>
                    </button>
                  </div>
                </div>
              )
            )}

            {/* 3. Marketplace Orders & Tracking */}
            {activeTab === 'orders' && (
              <OrdersScreen
                language={lang}
                currentUser={currentUser}
                onNavigateToNegotiation={() => setActiveTab('inquiries')}
              />
            )}

            {/* 4. Notifications Center */}
            {activeTab === 'notifications' && (
              <NotificationsScreen
                language={lang}
                currentUser={currentUser}
                onNavigate={(tab) => setActiveTab(tab)}
              />
            )}

            {/* 5. Profile & Settings */}
            {activeTab === 'profile' && (
              <ProfileScreen
                language={lang}
                currentUser={currentUser}
                onUpdateUser={(updated) => {
                  setCurrentUser(updated);
                  localStorage.setItem(SESSION_STORAGE_KEY, JSON.stringify(updated));
                }}
                onSwitchUserDemo={handleSwitchUserDemo}
                onLogout={handleLogout}
              />
            )}

            {/* 6. Messages & Negotiations */}
            {activeTab === 'inquiries' && (
              <InquiriesScreen
                inquiries={inquiries}
                language={lang}
                currentUser={currentUser}
                onUpdateStatus={handleUpdateInquiryStatus}
                onSendReply={async (replyData) => {
                  await handleSendInquiry({
                    listingId: replyData.listingId || '',
                    listingTitle: replyData.listingTitle || 'Produce Listing',
                    receiverId: replyData.receiverId || '',
                    receiverName: replyData.receiverName || '',
                    messageText: replyData.messageText || '',
                  });
                }}
              />
            )}
            {activeTab === 'farm' && isFarmer && (
              <FarmManagementScreen
                language={lang}
                currentUser={currentUser}
                initialOpenModal={targetModalAction}
                initialPrefilledData={targetExtraData}
                onOpenVoiceAssistant={() => setIsVoiceModalOpen(true)}
              />
            )}
          </>
        )}
      </main>

      {/* Floating Voice Assistant Modal */}
      <VoiceAssistantModal
        isOpen={isVoiceModalOpen}
        onClose={() => setIsVoiceModalOpen(false)}
        language={lang}
        currentUser={currentUser}
        onNavigateTab={handleVoiceNavigate}
      />

      {/* Bottom Navigation Bar */}
      <Navigation
        activeTab={activeTab}
        onTabChange={(tab) => {
          setTargetModalAction(null);
          setTargetExtraData(null);
          setActiveTab(tab);
        }}
        language={lang}
        currentUser={currentUser}
        unreadInquiriesCount={unreadInquiriesCount}
        unreadNotificationsCount={unreadNotificationsCount}
        onOpenVoiceAssistant={() => setIsVoiceModalOpen(true)}
        onOpenPostModal={() => {
          setActiveTab('marketplace');
          setIsPostModalOpen(true);
        }}
      />
    </div>
  );
}

export default App;
