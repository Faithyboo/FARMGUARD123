import React, { useState, useMemo, useEffect, useRef } from 'react';
import {
  Search,
  PlusCircle,
  Phone,
  MessageCircle,
  MapPin,
  Tag,
  ShoppingBag,
  SlidersHorizontal,
  X,
  CheckCircle2,
  Package,
  Layers,
  ArrowUpDown,
  Send,
  AlertCircle,
  HelpCircle,
  Share2,
  Tractor,
  ShoppingCart,
  Stethoscope,
  Camera,
  Upload,
  Image as ImageIcon,
  Sparkles,
} from 'lucide-react';
import { MarketplaceListing, ListingType, ListingCategory, Language, User } from '../types/index.js';
import { processImageFile } from '../utils/imageUtils.js';
import { VoiceInputButton } from './VoiceInputButton.js';
import { createWhatsAppUrl } from '../utils/whatsapp.js';

interface MarketplaceScreenProps {
  listings: MarketplaceListing[];
  language: Language;
  currentUser: User;
  onPostListing: (listing: Partial<MarketplaceListing>) => Promise<void>;
  onSendInquiry: (inquiry: {
    listingId: string;
    listingTitle: string;
    receiverId: string;
    receiverName: string;
    offeredPriceFcfa?: number;
    requestedQuantity?: number;
    messageText: string;
  }) => Promise<void>;
  isPostModalOpen: boolean;
  setIsPostModalOpen: (open: boolean) => void;
  onOpenCropDoctor?: () => void;
}

const REGIONS = [
  'All Regions',
  'North West',
  'West',
  'Littoral',
  'Centre',
  'South West',
  'East',
  'North',
  'Far North',
  'Adamawa',
  'South',
];

const CATEGORIES: { id: string; labelEn: string; labelFr: string }[] = [
  { id: 'all', labelEn: 'All Categories', labelFr: 'Toutes Catégories' },
  { id: 'Tubers & Roots', labelEn: 'Tubers & Roots', labelFr: 'Tubercules & Racines' },
  { id: 'Vegetables', labelEn: 'Vegetables', labelFr: 'Légumes' },
  { id: 'Cereals & Grains', labelEn: 'Cereals & Grains', labelFr: 'Céréales & Grains' },
  { id: 'Cash Crops & Fruits', labelEn: 'Cash Crops & Fruits', labelFr: 'Cultures de Rente' },
  { id: 'Legumes', labelEn: 'Legumes (Beans)', labelFr: 'Légumineuses (Haricots)' },
  { id: 'Seeds & Seedlings', labelEn: 'Seeds & Seedlings', labelFr: 'Semences Certifiées' },
  { id: 'Fertilizer & Chemicals', labelEn: 'Agro-Inputs & Chemicals', labelFr: 'Intrants & Produits' },
];

const PRESET_IMAGES = [
  { label: 'Irish Potatoes', url: 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=600&q=80' },
  { label: 'Red Tomatoes', url: 'https://images.unsplash.com/photo-1592924357228-91a4daadcfea?auto=format&fit=crop&w=600&q=80' },
  { label: 'White Maize', url: 'https://images.unsplash.com/photo-1551754655-cd27e38d2076?auto=format&fit=crop&w=600&q=80' },
  { label: 'Sweet Plantains', url: 'https://images.unsplash.com/photo-1603052875302-d376b7c0638a?auto=format&fit=crop&w=600&q=80' },
  { label: 'Seed Potatoes', url: 'https://images.unsplash.com/photo-1590165482129-1b8b27698780?auto=format&fit=crop&w=600&q=80' },
  { label: 'Agrochemicals', url: 'https://images.unsplash.com/photo-1585314062340-f1a5a7c9328d?auto=format&fit=crop&w=600&q=80' },
];

export const MarketplaceScreen: React.FC<MarketplaceScreenProps> = ({
  listings,
  language,
  currentUser,
  onPostListing,
  onSendInquiry,
  isPostModalOpen,
  setIsPostModalOpen,
  onOpenCropDoctor,
}) => {
  const isEn = language === 'en';
  const isFarmer = currentUser?.role?.toLowerCase() === 'farmer';

  // Filters state
  const [activeTabType, setActiveTabType] = useState<'all' | 'sell' | 'buy'>('all');
  const [selectedCategory, setSelectedCategory] = useState<string>('all');
  const [selectedRegion, setSelectedRegion] = useState<string>('All Regions');
  const [searchQuery, setSearchQuery] = useState<string>('');
  const [sortBy, setSortBy] = useState<'newest' | 'price_low' | 'price_high'>('newest');

  // Offer / Message Modal state
  const [activeOfferListing, setActiveOfferListing] = useState<MarketplaceListing | null>(null);
  const [offerPrice, setOfferPrice] = useState<string>('');
  const [offerQuantity, setOfferQuantity] = useState<string>('');
  const [offerMessage, setOfferMessage] = useState<string>('');
  const [isSendingInquiry, setIsSendingInquiry] = useState(false);
  const [inquirySuccess, setInquirySuccess] = useState(false);

  // New Listing Form state
  const [postType, setPostType] = useState<ListingType>(isFarmer ? 'sell' : 'buy');
  const [postTitle, setPostTitle] = useState('');
  const [postCropName, setPostCropName] = useState('');
  const [postCategory, setPostCategory] = useState<ListingCategory>('Vegetables');
  const [postPrice, setPostPrice] = useState('');
  const [postUnit, setPostUnit] = useState<MarketplaceListing['priceUnit']>('bag (50kg)');
  const [postQuantity, setPostQuantity] = useState('');
  const [postMinOrder, setPostMinOrder] = useState('1');
  const [postRegion, setPostRegion] = useState(currentUser?.region || 'North West');
  const [postTown, setPostTown] = useState(currentUser?.location || 'Santa Market, Bamenda');
  const [postPosterName, setPostPosterName] = useState(currentUser?.fullName || 'Tanyi Emmanuel');
  const [postPosterRole, setPostPosterRole] = useState<MarketplaceListing['posterRole']>(
    isFarmer ? 'Farmer' : 'Wholesaler'
  );
  const [postPhone, setPostPhone] = useState(currentUser?.phoneNumber || '+237 677 89 45 12');
  const [postWhatsapp, setPostWhatsapp] = useState('237677894512');
  const [postDescription, setPostDescription] = useState('');
  const [postImageUrl, setPostImageUrl] = useState(PRESET_IMAGES[0].url);
  const [postGrade, setPostGrade] = useState<MarketplaceListing['qualityGrade']>('Grade A (Export / Premium)');
  const [isSubmittingPost, setIsSubmittingPost] = useState(false);
  const [postImageError, setPostImageError] = useState<string | null>(null);

  const postFileInputRef = useRef<HTMLInputElement>(null);
  const postCameraInputRef = useRef<HTMLInputElement>(null);

  const handlePostPhotoUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      try {
        setPostImageError(null);
        const base64 = await processImageFile(file);
        setPostImageUrl(base64);
      } catch (err: any) {
        console.error('Failed to upload listing photo:', err);
        setPostImageError(isEn ? 'Failed to process image file.' : 'Erreur lors du chargement de l\'image.');
      }
    }
    e.target.value = '';
  };

  // Update defaults when currentUser changes
  useEffect(() => {
    if (currentUser) {
      const isFarm = currentUser.role?.toLowerCase() === 'farmer';
      setPostPosterName(currentUser.fullName || '');
      setPostPhone(currentUser.phoneNumber || '');
      setPostTown(currentUser.location || '');
      setPostRegion(currentUser.region || 'North West');
      setPostPosterRole(isFarm ? 'Farmer' : 'Wholesaler');
      setPostType(isFarm ? 'sell' : 'buy');
      setPostWhatsapp(currentUser.phoneNumber?.replace(/\D/g, '') || '237677894512');
    }
  }, [currentUser]);

  // Filtered & Sorted listings
  const filteredListings = useMemo(() => {
    return (listings || [])
      .filter((item) => {
        if (!item) return false;
        if (activeTabType !== 'all' && item.type !== activeTabType) return false;
        if (selectedCategory !== 'all' && item.category !== selectedCategory) return false;
        if (selectedRegion !== 'All Regions' && !item.region?.toLowerCase().includes(selectedRegion.toLowerCase())) return false;
        if (searchQuery.trim()) {
          const q = searchQuery.toLowerCase();
          const matchesTitle = item.title?.toLowerCase().includes(q);
          const matchesCrop = item.cropName?.toLowerCase().includes(q);
          const matchesTown = item.townOrMarket?.toLowerCase().includes(q);
          const matchesRegion = item.region?.toLowerCase().includes(q);
          const matchesPoster = item.posterName?.toLowerCase().includes(q);
          if (!matchesTitle && !matchesCrop && !matchesTown && !matchesRegion && !matchesPoster) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'newest') return new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime();
        if (sortBy === 'price_low') return (a.priceFcfa || 0) - (b.priceFcfa || 0);
        if (sortBy === 'price_high') return (b.priceFcfa || 0) - (a.priceFcfa || 0);
        return 0;
      });
  }, [listings, activeTabType, selectedCategory, selectedRegion, searchQuery, sortBy]);

  // Handle Send Offer
  const handleSendOfferSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!activeOfferListing) return;

    try {
      setIsSendingInquiry(true);
      await onSendInquiry({
        listingId: activeOfferListing.id,
        listingTitle: activeOfferListing.title,
        receiverId: activeOfferListing.posterId,
        receiverName: activeOfferListing.posterName,
        offeredPriceFcfa: offerPrice ? Number(offerPrice) : undefined,
        requestedQuantity: offerQuantity ? Number(offerQuantity) : undefined,
        messageText:
          offerMessage ||
          `Hello ${activeOfferListing.posterName}, I am contacting you regarding your listing "${activeOfferListing.title}". Let us discuss terms.`,
      });
      setInquirySuccess(true);
      setTimeout(() => {
        setInquirySuccess(false);
        setActiveOfferListing(null);
        setOfferPrice('');
        setOfferQuantity('');
        setOfferMessage('');
      }, 1800);
    } catch (err) {
      console.error(err);
    } finally {
      setIsSendingInquiry(false);
    }
  };

  // Handle Post New Listing
  const handleCreatePost = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!postTitle || !postPrice || !postQuantity) return;

    try {
      setIsSubmittingPost(true);
      await onPostListing({
        type: postType,
        title: postTitle,
        cropName: postCropName || postTitle,
        category: postCategory,
        priceFcfa: Number(postPrice),
        priceUnit: postUnit,
        quantity: Number(postQuantity),
        minOrderQuantity: Number(postMinOrder) || 1,
        description: postDescription || (postType === 'sell' ? 'Fresh farm harvest ready for delivery.' : 'Looking for high quality produce.'),
        imageUrl: postImageUrl,
        region: postRegion,
        townOrMarket: postTown,
        posterId: currentUser.id || 'usr-farmer-tanyi',
        posterName: postPosterName,
        posterRole: postPosterRole,
        phoneNumber: postPhone,
        whatsappNumber: postWhatsapp.replace(/\D/g, ''),
        qualityGrade: postGrade,
        status: 'active',
      });
      setIsPostModalOpen(false);
      // Reset form
      setPostTitle('');
      setPostCropName('');
      setPostPrice('');
      setPostQuantity('');
      setPostDescription('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSubmittingPost(false);
    }
  };

  return (
    <div id="marketplace-screen-container" className="space-y-4 pb-20">
      {/* Sleek, Clean Marketplace Header */}
      <div
        id="marketplace-hero-card"
        className="bg-linear-to-br from-emerald-900 via-emerald-800 to-emerald-700 rounded-3xl p-5 sm:p-6 shadow-lg border border-emerald-700 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
      >
        <div className="space-y-1">
          <div className="flex items-center gap-2">
            <h1 className="text-lg sm:text-2xl font-extrabold tracking-tight text-white">
              {isEn ? 'Fresh from farm to market' : 'Du champ au marché'}
            </h1>
            <span
              className={`px-2 py-0.5 rounded-full text-[11px] font-bold uppercase tracking-wider ${
                isFarmer
                  ? 'bg-white/15 text-white border border-white/25'
                  : 'bg-amber-300 text-emerald-950 border border-amber-200'
              }`}
            >
              {isFarmer ? (isEn ? '🌾 Farmer View' : '🌾 Mode Agriculteur') : (isEn ? '🛒 Buyer View' : '🛒 Mode Acheteur')}
            </span>
          </div>
          <p className="text-xs text-emerald-50/85 max-w-xl leading-relaxed">
            {isFarmer
              ? isEn
                ? 'Sell your fresh farm produce directly to wholesale buyers, or review buyer demand requests.'
                : 'Vendez vos récoltes directement aux acheteurs et consultez les demandes d\'achat.'
              : isEn
              ? 'Browse fresh harvest produce for sale by farmers or post your produce requirements with target prices.'
              : 'Trouvez des récoltes fraîches ou publiez vos besoins de stock avec vos prix cibles.'}
          </p>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {isFarmer && onOpenCropDoctor && (
            <button
              id="hero-quick-cropdoctor-btn"
              onClick={onOpenCropDoctor}
              className="flex items-center justify-center gap-1.5 bg-white/12 hover:bg-white/20 text-white font-bold px-3 py-2.5 rounded-xl border border-white/20 text-xs transition-colors"
            >
              <Stethoscope className="w-4 h-4 text-emerald-600" />
              <span>{isEn ? 'AI Plant Doctor' : 'Docteur Plante'}</span>
            </button>
          )}

          <button
            id="hero-post-listing-btn"
            onClick={() => {
              setPostType(isFarmer ? 'sell' : 'buy');
              setIsPostModalOpen(true);
            }}
            className="flex items-center justify-center gap-1.5 bg-amber-400 hover:bg-amber-300 text-emerald-950 font-extrabold px-3.5 py-2.5 rounded-xl shadow-sm text-xs sm:text-sm transition-all"
          >
            <PlusCircle className="w-4 h-4" />
            <span>
              {isFarmer
                ? isEn
                  ? '+ Sell Produce'
                  : '+ Vendre Récolte'
                : isEn
                ? '+ Post Produce Needed'
                : '+ Demande d’Achat'}
            </span>
          </button>
        </div>
      </div>

      {/* Main Filter & Navigation Tabs */}
      <div id="marketplace-filter-section" className="bg-white rounded-2xl p-4 shadow-sm border border-slate-100 space-y-3">
        {/* Type Toggle: All vs For Sale vs Buy Requests */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
          <button
            id="filter-type-all"
            onClick={() => setActiveTabType('all')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap ${
              activeTabType === 'all'
                ? 'bg-emerald-900 text-white shadow-sm'
                : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
            }`}
          >
            {isEn ? 'All Listings' : 'Toutes les Annonces'} ({listings.length})
          </button>
          <button
            id="filter-type-sell"
            onClick={() => setActiveTabType('sell')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTabType === 'sell'
                ? 'bg-emerald-700 text-white shadow-sm'
                : 'bg-emerald-50 text-emerald-800 hover:bg-emerald-100'
            }`}
          >
            <span>🌾 {isEn ? 'Produce For Sale (Farmers)' : 'Récoltes à Vendre (Agriculteurs)'}</span>
            <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${activeTabType === 'sell' ? 'bg-emerald-800/40 text-white' : 'bg-emerald-200 text-emerald-900'}`}>
              {listings.filter((l) => l.type === 'sell').length}
            </span>
          </button>
          <button
            id="filter-type-buy"
            onClick={() => setActiveTabType('buy')}
            className={`px-3.5 py-2 rounded-xl text-xs sm:text-sm font-semibold transition-all whitespace-nowrap flex items-center gap-1.5 ${
              activeTabType === 'buy'
                ? 'bg-amber-500 text-emerald-950 shadow-sm'
                : 'bg-amber-50 text-amber-900 hover:bg-amber-100'
            }`}
          >
            <span>📢 {isEn ? 'Produce Needed (Buyers)' : 'Demandes d\'Achat (Acheteurs)'}</span>
            <span className={`text-[11px] px-1.5 py-0.2 rounded-full ${activeTabType === 'buy' ? 'bg-amber-600/25 text-emerald-950' : 'bg-amber-200 text-amber-900'}`}>
              {listings.filter((l) => l.type === 'buy').length}
            </span>
          </button>
        </div>

        {/* Search Bar + Voice Mic Transcription + Region + Sort */}
        <div className="grid grid-cols-1 sm:grid-cols-12 gap-2.5 pt-1">
          <div className="sm:col-span-6 relative flex items-center">
            <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              id="marketplace-search-input"
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder={isEn ? 'Search produce, town, seller (e.g. Potato, Santa)...' : 'Rechercher produit, ville, vendeur...'}
              className="w-full pl-9 pr-16 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 focus:bg-white"
            />
            <div className="absolute right-2 flex items-center gap-1">
              {searchQuery && (
                <button
                  onClick={() => setSearchQuery('')}
                  className="text-slate-400 hover:text-slate-600 p-0.5"
                >
                  <X className="w-3.5 h-3.5" />
                </button>
              )}
              {/* Voice-to-Text transcribe directly into search input */}
              <VoiceInputButton
                language={language}
                size="sm"
                onTranscribed={(text) => setSearchQuery(text)}
              />
            </div>
          </div>

          <div className="sm:col-span-3">
            <select
              id="marketplace-region-select"
              value={selectedRegion}
              onChange={(e) => setSelectedRegion(e.target.value)}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-slate-700"
            >
              {REGIONS.map((reg) => (
                <option key={reg} value={reg}>
                  📍 {reg}
                </option>
              ))}
            </select>
          </div>

          <div className="sm:col-span-3">
            <select
              id="marketplace-sort-select"
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as any)}
              className="w-full py-2 px-3 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-500 font-medium text-slate-700"
            >
              <option value="newest">🕒 {isEn ? 'Newest First' : 'Plus récents'}</option>
              <option value="price_low">💰 {isEn ? 'Price: Low to High' : 'Prix: Croissant'}</option>
              <option value="price_high">💎 {isEn ? 'Price: High to Low' : 'Prix: Décroissant'}</option>
            </select>
          </div>
        </div>

        {/* Category Pill Badges */}
        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 pt-1 no-scrollbar">
          {CATEGORIES.map((cat) => {
            const isSelected = selectedCategory === cat.id;
            return (
              <button
                key={cat.id}
                id={`cat-chip-${cat.id}`}
                onClick={() => setSelectedCategory(cat.id)}
                className={`px-3 py-1.5 rounded-lg text-xs font-medium whitespace-nowrap transition-all ${
                  isSelected
                    ? 'bg-emerald-900 text-white font-semibold shadow-xs'
                    : 'bg-slate-100 text-slate-600 hover:bg-slate-200'
                }`}
              >
                {isEn ? cat.labelEn : cat.labelFr}
              </button>
            );
          })}
        </div>
      </div>

      {/* Results Count & Active Info */}
      <div className="flex items-center justify-between px-1 text-xs text-slate-500">
        <span>
          {isEn
            ? `${filteredListings.length} verified marketplace listings`
            : `${filteredListings.length} annonces vérifiées sur le marché`}
        </span>
        {(searchQuery || selectedRegion !== 'All Regions' || selectedCategory !== 'all') && (
          <button
            onClick={() => {
              setSearchQuery('');
              setSelectedRegion('All Regions');
              setSelectedCategory('all');
            }}
            className="text-emerald-700 font-semibold hover:underline"
          >
            {isEn ? 'Reset Filters' : 'Réinitialiser'}
          </button>
        )}
      </div>

      {/* Listings Grid */}
      {filteredListings.length === 0 ? (
        <div
          id="no-listings-card"
          className="bg-white rounded-2xl p-8 text-center border border-dashed border-slate-200 space-y-3"
        >
          <div className="w-12 h-12 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center mx-auto">
            <AlertCircle className="w-6 h-6" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold text-slate-800">
              {isEn ? 'No listings found matching your criteria' : 'Aucune annonce trouvée'}
            </h3>
            <p className="text-xs text-slate-500 max-w-md mx-auto">
              {isEn
                ? 'Try broadening your search keywords or switching regions. You can also publish a produce listing or buy demand!'
                : 'Essayez d\'élargir vos filtres de recherche ou publiez votre propre annonce.'}
            </p>
          </div>
          <button
            onClick={() => setIsPostModalOpen(true)}
            className="inline-flex items-center gap-2 bg-emerald-700 text-white px-4 py-2 rounded-xl text-xs font-semibold hover:bg-emerald-800"
          >
            <PlusCircle className="w-4 h-4" />
            <span>{isEn ? 'Post Listing Now' : 'Publier Maintenant'}</span>
          </button>
        </div>
      ) : (
        <div id="marketplace-grid" className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(filteredListings || []).map((listing) => {
            const isBuyRequest = listing.type === 'buy';
            const whatsappMessage = isBuyRequest
              ? `Hello ${listing.posterName || 'Buyer'}, I am a farmer on FarmGuard. I saw your request for ${listing.quantity || 1} ${listing.priceUnit || 'units'} of ${listing.cropName || listing.title} in ${listing.townOrMarket || 'Cameroon'}. I have produce available.`
              : `Hello ${listing.posterName || 'Seller'}, I saw your listing for "${listing.title}" (${listing.quantity || 1} ${listing.priceUnit || 'units'} at ${(listing.priceFcfa || 0).toLocaleString()} FCFA) on FarmGuard. I would like to purchase.`;
            const waUrl = createWhatsAppUrl(listing.whatsappNumber || listing.phoneNumber || '237677894512', whatsappMessage);

            return (
              <div
                key={listing.id}
                id={`listing-card-${listing.id}`}
                className="bg-white rounded-2xl border border-slate-100 shadow-xs hover:shadow-md transition-shadow overflow-hidden flex flex-col justify-between group"
              >
                <div>
                  {/* Image & Badges */}
                  <div className="relative h-44 bg-slate-100 overflow-hidden">
                    <img
                      src={listing.imageUrl || 'https://images.unsplash.com/photo-1518977676601-b53f82aba655?auto=format&fit=crop&w=600&q=80'}
                      alt={listing.title}
                      className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                      referrerPolicy="no-referrer"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/60 via-transparent to-black/20" />

                    {/* Type Badge (For Sale vs Wanted) */}
                    <div className="absolute top-3 left-3 flex flex-wrap gap-1.5">
                      <span
                        className={`px-2.5 py-1 rounded-lg text-[11px] font-bold tracking-wide uppercase shadow-sm ${
                          isBuyRequest
                            ? 'bg-blue-600 text-white'
                            : 'bg-emerald-600 text-white'
                        }`}
                      >
                        {isBuyRequest
                          ? isEn ? '📢 Buyer Demand' : '📢 Recherche Achat'
                          : isEn ? '🌾 Produce For Sale' : '🌾 Récolte à Vendre'}
                      </span>
                      {listing.qualityGrade && (
                        <span className="bg-black/60 backdrop-blur-xs text-white text-[10px] font-medium px-2 py-0.5 rounded-lg">
                          {listing.qualityGrade}
                        </span>
                      )}
                    </div>

                    {/* Region Pill */}
                    <div className="absolute bottom-2.5 left-3 flex items-center gap-1 text-white text-xs font-semibold drop-shadow-sm">
                      <MapPin className="w-3.5 h-3.5 text-amber-300 shrink-0" />
                      <span>{listing.townOrMarket || 'Cameroon'}</span>
                      <span className="text-white/70">({listing.region || 'National'})</span>
                    </div>
                  </div>

                  {/* Body Content */}
                  <div className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-2">
                      <h2 className="text-sm sm:text-base font-bold text-slate-900 leading-snug line-clamp-2">
                        {listing.title}
                      </h2>
                    </div>

                    {/* Price & Quantity Row */}
                    <div className="flex items-baseline justify-between bg-slate-50 p-2.5 rounded-xl border border-slate-100">
                      <div>
                        <span className="text-xs text-slate-500 block">
                          {isBuyRequest ? (isEn ? 'Target Price' : 'Prix Cible') : (isEn ? 'Price' : 'Prix')}
                        </span>
                        <span className="text-base sm:text-lg font-black text-emerald-800">
                          {(listing.priceFcfa || 0).toLocaleString()} FCFA
                        </span>
                        <span className="text-xs text-slate-500 font-normal"> / {listing.priceUnit || 'unit'}</span>
                      </div>
                      <div className="text-right">
                        <span className="text-xs text-slate-500 block">
                          {isBuyRequest ? (isEn ? 'Qty Needed' : 'Besoin') : (isEn ? 'Qty Available' : 'Disponible')}
                        </span>
                        <span className="text-xs sm:text-sm font-bold text-slate-800">
                          {listing.quantity || 1} {(listing.priceUnit ? String(listing.priceUnit).split(' ')[0] : 'unit')}s
                        </span>
                      </div>
                    </div>

                    <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                      {listing.description}
                    </p>

                    {/* Seller / Buyer Profile Details */}
                    <div className="flex items-center justify-between pt-1 border-t border-slate-100 text-xs">
                      <div className="flex items-center gap-2">
                        <div className="w-7 h-7 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs">
                          {(listing.posterName || 'F').charAt(0)}
                        </div>
                        <div>
                          <div className="font-semibold text-slate-900 text-xs">{listing.posterName || 'User'}</div>
                          <div className="text-[11px] text-slate-500">{listing.posterRole || 'Member'}</div>
                        </div>
                      </div>
                      <span className="text-[10px] text-slate-400">
                        {listing.createdAt ? new Date(listing.createdAt).toLocaleDateString() : 'Recent'}
                      </span>
                    </div>
                  </div>
                </div>

                {/* Direct WhatsApp & Contact Action Footer */}
                <div className="p-3 bg-slate-50/90 border-t border-slate-100 flex items-center gap-2">
                  <a
                    id={`btn-whatsapp-${listing.id}`}
                    href={waUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex-1 flex items-center justify-center gap-1.5 bg-[#25D366] hover:bg-[#20bd5a] text-white py-2 px-2.5 rounded-xl text-xs font-bold shadow-sm transition-all"
                  >
                    <MessageCircle className="w-4 h-4 fill-white text-[#25D366]" />
                    <span>WhatsApp</span>
                  </a>

                  <a
                    id={`btn-call-${listing.id}`}
                    href={`tel:${listing.phoneNumber}`}
                    className="flex-1 flex items-center justify-center gap-1 bg-white hover:bg-slate-100 text-slate-800 border border-slate-200 py-2 rounded-xl text-xs font-semibold shadow-xs transition-colors"
                  >
                    <Phone className="w-3.5 h-3.5 text-emerald-600" />
                    <span>{isEn ? 'Call' : 'Appeler'}</span>
                  </a>

                  <button
                    id={`btn-make-offer-${listing.id}`}
                    onClick={() => {
                      setActiveOfferListing(listing);
                      setOfferPrice(listing.priceFcfa.toString());
                      setOfferQuantity(listing.quantity.toString());
                    }}
                    className="flex-1 flex items-center justify-center gap-1 bg-slate-900 hover:bg-slate-800 text-white py-2 rounded-xl text-xs font-semibold shadow-xs transition-colors"
                  >
                    <Send className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isEn ? 'Offer' : 'Négocier'}</span>
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* --- IN-APP OFFER & NEGOTIATION MODAL --- */}
      {activeOfferListing && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full p-5 shadow-2xl border border-slate-100 space-y-4 animate-in fade-in zoom-in duration-200">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <span className="text-xs font-semibold text-emerald-700 uppercase tracking-wide">
                  {isEn ? 'In-App Negotiation & Direct Offer' : 'Négociation Directe'}
                </span>
                <h3 className="text-base font-bold text-slate-900 line-clamp-1">
                  {activeOfferListing.title}
                </h3>
              </div>
              <button
                onClick={() => setActiveOfferListing(null)}
                className="text-slate-400 hover:text-slate-600 p-1 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {inquirySuccess ? (
              <div className="p-6 text-center space-y-2 bg-emerald-50 rounded-xl border border-emerald-100">
                <CheckCircle2 className="w-10 h-10 text-emerald-600 mx-auto" />
                <h4 className="text-sm font-bold text-emerald-900">
                  {isEn ? 'Offer Sent Successfully!' : 'Offre Envoyée avec Succès!'}
                </h4>
                <p className="text-xs text-emerald-700">
                  {isEn
                    ? `Your message has been delivered to ${activeOfferListing.posterName}. They will receive your offer in their Chats tab.`
                    : `Votre offre a été transmise à ${activeOfferListing.posterName}.`}
                </p>
              </div>
            ) : (
              <form onSubmit={handleSendOfferSubmit} className="space-y-3.5">
                <div className="bg-slate-50 p-3 rounded-xl text-xs text-slate-600 space-y-1">
                  <div className="flex justify-between">
                    <span className="text-slate-500">{isEn ? 'Listed Price:' : 'Prix affiché:'}</span>
                    <span className="font-bold text-slate-800">
                      {activeOfferListing.priceFcfa.toLocaleString()} FCFA / {activeOfferListing.priceUnit}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span className="text-slate-500">{isEn ? 'Contact:' : 'Contact:'}</span>
                    <span className="font-semibold text-slate-700">
                      {activeOfferListing.posterName} ({activeOfferListing.phoneNumber})
                    </span>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-2.5">
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      {isEn ? 'Your Offer (FCFA / unit)' : 'Votre Offre (FCFA / unité)'}
                    </label>
                    <input
                      type="number"
                      value={offerPrice}
                      onChange={(e) => setOfferPrice(e.target.value)}
                      placeholder="e.g. 21000"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-emerald-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    />
                  </div>
                  <div>
                    <label className="text-xs font-semibold text-slate-700 block mb-1">
                      {isEn ? 'Quantity Desired' : 'Quantité Souhaitée'}
                    </label>
                    <input
                      type="number"
                      value={offerQuantity}
                      onChange={(e) => setOfferQuantity(e.target.value)}
                      placeholder="e.g. 50"
                      className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">
                      {isEn ? 'Message / Delivery Terms' : 'Message / Modalités'}
                    </label>
                    <VoiceInputButton
                      language={language}
                      size="sm"
                      onTranscribed={(text) => setOfferMessage((prev) => (prev ? `${prev} ${text}` : text))}
                    />
                  </div>
                  <textarea
                    rows={3}
                    value={offerMessage}
                    onChange={(e) => setOfferMessage(e.target.value)}
                    placeholder={
                      isEn
                        ? 'e.g. Hello, I can purchase 50 bags if delivered to Sandaga Douala by Friday...'
                        : 'Ex: Bonjour, je prends 50 sacs si livraison à Sandaga Douala...'
                    }
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white resize-none"
                  />
                </div>

                <div className="flex items-center gap-2 pt-2">
                  <button
                    type="button"
                    onClick={() => setActiveOfferListing(null)}
                    className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                  >
                    {isEn ? 'Cancel' : 'Annuler'}
                  </button>
                  <button
                    type="submit"
                    disabled={isSendingInquiry}
                    className="flex-1 py-2.5 rounded-xl bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50"
                  >
                    <Send className="w-3.5 h-3.5" />
                    <span>{isSendingInquiry ? (isEn ? 'Sending...' : 'Envoi...') : isEn ? 'Submit Offer' : 'Envoyer l\'Offre'}</span>
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}

      {/* --- POST NEW PRODUCE LISTING (FARMER) OR BUY DEMAND (BUYER) MODAL --- */}
      {isPostModalOpen && (
        <div className="fixed inset-0 z-50 bg-black/60 backdrop-blur-xs flex items-center justify-center p-3 sm:p-4 overflow-y-auto">
          <div className="bg-white rounded-2xl max-w-xl w-full p-5 sm:p-6 shadow-2xl border border-slate-100 space-y-4 my-8 animate-in fade-in zoom-in duration-200">
            <div className="flex items-start justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-lg font-bold text-slate-900">
                  {postType === 'sell'
                    ? isEn
                      ? '🌾 Post Farm Produce for Sale'
                      : '🌾 Vendre une Récolte Agricole'
                    : isEn
                    ? '📢 Post Produce Needed / Buy Request'
                    : '📢 Publier une Demande d\'Achat'}
                </h3>
                <p className="text-xs text-slate-500">
                  {postType === 'sell'
                    ? isEn
                      ? 'Farmers: Publish harvest with price, photo, and WhatsApp for direct buyer orders.'
                      : 'Agriculteurs : Publiez vos récoltes avec prix, photos et WhatsApp pour les acheteurs.'
                    : isEn
                    ? 'Buyers: Post what crops you need to buy and receive supply offers from farmers.'
                    : 'Acheteurs : Indiquez les produits recherchés et recevez les offres des producteurs.'}
                </p>
              </div>
              <button
                onClick={() => setIsPostModalOpen(false)}
                className="text-slate-400 hover:text-slate-600 p-1.5 rounded-lg"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreatePost} className="space-y-3.5 text-xs sm:text-sm">
              {/* Type Switcher: Produce for Sale vs Buy Request */}
              <div className="grid grid-cols-2 gap-2 bg-slate-100 p-1 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPostType('sell')}
                  className={`py-2 rounded-lg font-bold text-xs transition-all ${
                    postType === 'sell'
                      ? 'bg-emerald-700 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  🌾 {isEn ? 'Farmer: Sell Produce' : 'Agriculteur : Vendre Récolte'}
                </button>
                <button
                  type="button"
                  onClick={() => setPostType('buy')}
                  className={`py-2 rounded-lg font-bold text-xs transition-all ${
                    postType === 'buy'
                      ? 'bg-blue-700 text-white shadow-xs'
                      : 'text-slate-600 hover:text-slate-900'
                  }`}
                >
                  📢 {isEn ? 'Buyer: Request Produce' : 'Acheteur : Demande d\'Achat'}
                </button>
              </div>

              {/* Title & Voice-to-Text Input */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    {isEn ? 'Listing Title' : 'Titre de l\'Annonce'} *
                  </label>
                  <VoiceInputButton
                    language={language}
                    size="sm"
                    onTranscribed={(text) => setPostTitle(text)}
                  />
                </div>
                <input
                  type="text"
                  required
                  value={postTitle}
                  onChange={(e) => setPostTitle(e.target.value)}
                  placeholder={
                    postType === 'sell'
                      ? (isEn ? 'e.g. 50 Bags of Fresh Santa Irish Potatoes' : 'Ex: 50 Sacs de Pommes de Terre de Santa')
                      : (isEn ? 'e.g. URGENT: Need 40 Crates of Fresh Tomatoes in Douala' : 'Ex: Recherche urgente 40 caisses de tomates à Douala')
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                />
              </div>

              {/* Category & Crop */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {isEn ? 'Category' : 'Catégorie'} *
                  </label>
                  <select
                    value={postCategory}
                    onChange={(e) => setPostCategory(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="Tubers & Roots">Tubers & Roots</option>
                    <option value="Vegetables">Vegetables</option>
                    <option value="Cereals & Grains">Cereals & Grains</option>
                    <option value="Cash Crops & Fruits">Cash Crops & Fruits</option>
                    <option value="Legumes">Legumes (Beans)</option>
                    <option value="Seeds & Seedlings">Seeds & Seedlings</option>
                    <option value="Fertilizer & Chemicals">Agro-Chemicals & Fertilizers</option>
                    <option value="Tools & Equipment">Tools & Equipment</option>
                    <option value="Livestock & Poultry">Livestock & Poultry</option>
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">
                      {isEn ? 'Crop Name' : 'Nom du Produit'}
                    </label>
                    <VoiceInputButton
                      language={language}
                      size="sm"
                      onTranscribed={(text) => setPostCropName(text)}
                    />
                  </div>
                  <input
                    type="text"
                    value={postCropName}
                    onChange={(e) => setPostCropName(e.target.value)}
                    placeholder="e.g. Irish Potato, Tomato"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Price, Unit, Quantity */}
              <div className="grid grid-cols-3 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {postType === 'sell' ? (isEn ? 'Price (FCFA)' : 'Prix (FCFA)') : (isEn ? 'Target Price' : 'Prix Cible')} *
                  </label>
                  <input
                    type="number"
                    required
                    value={postPrice}
                    onChange={(e) => setPostPrice(e.target.value)}
                    placeholder="e.g. 22000"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-emerald-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {isEn ? 'Unit' : 'Unité'} *
                  </label>
                  <select
                    value={postUnit}
                    onChange={(e) => setPostUnit(e.target.value as any)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    <option value="bag (50kg)">bag (50kg)</option>
                    <option value="bag (100kg)">bag (100kg)</option>
                    <option value="crate">crate</option>
                    <option value="bunch">bunch</option>
                    <option value="kg">kg</option>
                    <option value="ton">ton</option>
                    <option value="piece">piece</option>
                    <option value="bucket">bucket</option>
                    <option value="liter">liter</option>
                    <option value="sachet">sachet</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {postType === 'sell' ? (isEn ? 'Total Qty' : 'Quantité') : (isEn ? 'Qty Needed' : 'Besoin')} *
                  </label>
                  <input
                    type="number"
                    required
                    value={postQuantity}
                    onChange={(e) => setPostQuantity(e.target.value)}
                    placeholder="e.g. 50"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs sm:text-sm font-bold text-slate-800 focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Location: Region and Town */}
              <div className="grid grid-cols-2 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {isEn ? 'Cameroon Region' : 'Région'} *
                  </label>
                  <select
                    value={postRegion}
                    onChange={(e) => setPostRegion(e.target.value)}
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 font-medium"
                  >
                    {REGIONS.filter((r) => r !== 'All Regions').map((r) => (
                      <option key={r} value={r}>
                        {r}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <div className="flex items-center justify-between mb-1">
                    <label className="text-xs font-semibold text-slate-700">
                      {isEn ? 'Town or Market' : 'Ville ou Marché'} *
                    </label>
                    <VoiceInputButton
                      language={language}
                      size="sm"
                      onTranscribed={(text) => setPostTown(text)}
                    />
                  </div>
                  <input
                    type="text"
                    required
                    value={postTown}
                    onChange={(e) => setPostTown(e.target.value)}
                    placeholder="e.g. Santa Market / Sandaga Douala"
                    className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white"
                  />
                </div>
              </div>

              {/* Contact Info: Name, Role, Phone, WhatsApp */}
              <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {isEn ? 'Your Name' : 'Votre Nom'}
                  </label>
                  <input
                    type="text"
                    value={postPosterName}
                    onChange={(e) => setPostPosterName(e.target.value)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {isEn ? 'Your Role' : 'Rôle'}
                  </label>
                  <select
                    value={postPosterRole}
                    onChange={(e) => setPostPosterRole(e.target.value as any)}
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-medium"
                  >
                    <option value="Farmer">Farmer</option>
                    <option value="Wholesaler">Wholesaler</option>
                    <option value="Buyam-Sellam">Buyam-Sellam</option>
                    <option value="Cooperative">Cooperative</option>
                    <option value="Agro-Dealer">Agro-Dealer</option>
                    <option value="Restaurant / Processor">Restaurant / Processor</option>
                    <option value="Consumer">Consumer</option>
                  </select>
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    {isEn ? 'Phone Number' : 'Téléphone'} *
                  </label>
                  <input
                    type="text"
                    required
                    value={postPhone}
                    onChange={(e) => setPostPhone(e.target.value)}
                    placeholder="+237 677 89 45 12"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs"
                  />
                </div>

                <div>
                  <label className="text-xs font-semibold text-slate-700 block mb-1">
                    WhatsApp Number *
                  </label>
                  <input
                    type="text"
                    required
                    value={postWhatsapp}
                    onChange={(e) => setPostWhatsapp(e.target.value)}
                    placeholder="237677894512"
                    className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-emerald-800"
                  />
                </div>
              </div>

              {/* Photo Selector with Upload, Camera, and Presets */}
              <div>
                <label className="text-xs font-semibold text-slate-700 block mb-1">
                  {isEn ? 'Listing Photo (Upload, Camera, or Choose Preset)' : 'Photo de l\'annonce (Téléverser, Caméra ou Exemple)'}
                </label>

                {postImageError && (
                  <div className="p-2 mb-2 bg-red-50 border border-red-200 text-red-700 text-xs rounded-xl flex items-center gap-1.5">
                    <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                    <span>{postImageError}</span>
                  </div>
                )}

                {/* Hidden input elements */}
                <input
                  id="marketplace-photo-file-input"
                  ref={postFileInputRef}
                  type="file"
                  accept="image/*"
                  onChange={handlePostPhotoUpload}
                  className="sr-only"
                />
                <input
                  id="marketplace-photo-camera-input"
                  ref={postCameraInputRef}
                  type="file"
                  accept="image/*"
                  capture="environment"
                  onChange={handlePostPhotoUpload}
                  className="sr-only"
                />

                {/* Upload & Camera Action Buttons */}
                <div className="grid grid-cols-2 gap-2 mb-2.5">
                  <label
                    htmlFor="marketplace-photo-camera-input"
                    className="cursor-pointer bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold py-2 px-3 rounded-xl border border-slate-700 flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Camera className="w-3.5 h-3.5 text-amber-400" />
                    <span>{isEn ? 'Take Photo' : 'Prendre Photo'}</span>
                  </label>

                  <label
                    htmlFor="marketplace-photo-file-input"
                    className="cursor-pointer bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold py-2 px-3 rounded-xl flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                  >
                    <Upload className="w-3.5 h-3.5 text-white" />
                    <span>{isEn ? 'Upload Photo' : 'Téléverser'}</span>
                  </label>
                </div>

                {/* Current Active Preview */}
                {postImageUrl && (
                  <div className="relative mb-2.5 h-28 rounded-xl overflow-hidden border border-slate-200 bg-slate-100 group">
                    <img
                      src={postImageUrl}
                      alt="Listing preview"
                      className="w-full h-full object-cover"
                      referrerPolicy="no-referrer"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 flex items-center justify-center transition-opacity">
                      <span className="text-white text-xs font-semibold bg-black/60 px-2.5 py-1 rounded-lg">
                        {isEn ? 'Selected Image Preview' : 'Aperçu de l\'image'}
                      </span>
                    </div>
                  </div>
                )}

                {/* Quick Presets */}
                <p className="text-[11px] text-slate-500 font-medium mb-1">
                  {isEn ? 'Or select a quick Cameroon crop preset:' : 'Ou choisissez un exemple rapide :'}
                </p>
                <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar">
                  {PRESET_IMAGES.map((img) => (
                    <button
                      key={img.label}
                      type="button"
                      onClick={() => setPostImageUrl(img.url)}
                      className={`relative w-16 h-12 rounded-lg overflow-hidden border-2 shrink-0 transition-transform ${
                        postImageUrl === img.url ? 'border-emerald-600 scale-105 shadow-sm' : 'border-transparent opacity-70 hover:opacity-100'
                      }`}
                    >
                      <img src={img.url} alt={img.label} className="w-full h-full object-cover" referrerPolicy="no-referrer" />
                      <span className="absolute inset-x-0 bottom-0 bg-black/70 text-white text-[9px] text-center truncate px-0.5">
                        {img.label}
                      </span>
                    </button>
                  ))}
                </div>
              </div>

              {/* Description & Voice-to-Text */}
              <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-xs font-semibold text-slate-700">
                    {postType === 'sell'
                      ? (isEn ? 'Description & Harvest Notes' : 'Description & Notes de Récolte')
                      : (isEn ? 'Requirements & Delivery Location' : 'Exigences & Lieu de Livraison')}
                  </label>
                  <VoiceInputButton
                    language={language}
                    size="sm"
                    onTranscribed={(text) => setPostDescription((prev) => (prev ? `${prev} ${text}` : text))}
                  />
                </div>
                <textarea
                  rows={2}
                  value={postDescription}
                  onChange={(e) => setPostDescription(e.target.value)}
                  placeholder={
                    postType === 'sell'
                      ? (isEn ? 'e.g. Harvested this morning in Santa. Packaging in new 50kg bags. Pickup at farm gate or truck transport arranged.' : 'Ex: Récolté ce matin à Santa. Sacs de 50kg. Transport disponible vers Douala/Yaoundé.')
                      : (isEn ? 'e.g. Need 40 crates of fresh ripe tomatoes delivered to Sandaga Market Douala by Friday. Payment on delivery via Mobile Money or Cash.' : 'Ex: Besoin de 40 caisses de tomates mûres livrées à Sandaga Douala.')
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs resize-none"
                />
              </div>

              {/* Action Buttons */}
              <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
                <button
                  type="button"
                  onClick={() => setIsPostModalOpen(false)}
                  className="flex-1 py-2.5 rounded-xl border border-slate-200 text-slate-600 text-xs font-semibold hover:bg-slate-50"
                >
                  {isEn ? 'Cancel' : 'Annuler'}
                </button>
                <button
                  type="submit"
                  disabled={isSubmittingPost}
                  className="flex-1 py-2.5 rounded-xl bg-gradient-to-r from-emerald-700 to-teal-800 hover:from-emerald-800 hover:to-teal-900 text-white text-xs font-bold shadow-md flex items-center justify-center gap-1.5 disabled:opacity-50"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  <span>{isSubmittingPost ? (isEn ? 'Publishing...' : 'Publication...') : isEn ? 'Publish Listing' : 'Publier l\'Annonce'}</span>
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
