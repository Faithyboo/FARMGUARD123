import React, { useState } from 'react';
import {
  User as UserIcon,
  MapPin,
  Phone,
  Mail,
  Tractor,
  Layers,
  Sprout,
  Globe,
  ShieldCheck,
  Building2,
  RefreshCw,
  LogOut,
  Edit3,
  Check,
} from 'lucide-react';
import { Language, User } from '../types/index.js';
import { api } from '../services/api.js';

interface ProfileScreenProps {
  language: Language;
  currentUser: User | null;
  onUpdateUser?: (updated: User) => void;
  onSwitchUserDemo?: (role: 'farmer' | 'buyer') => void;
  onLogout?: () => void;
}

export const ProfileScreen: React.FC<ProfileScreenProps> = ({
  language,
  currentUser,
  onUpdateUser,
  onSwitchUserDemo,
  onLogout,
}) => {
  const isEn = language === 'en';
  const isFarmer = currentUser?.role?.toLowerCase() === 'farmer';

  const [isEditing, setIsEditing] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);
  const [isSaving, setIsSaving] = useState(false);
  const [fullName, setFullName] = useState(currentUser?.fullName || '');
  const [phoneNumber, setPhoneNumber] = useState(currentUser?.phoneNumber || '');
  const [location, setLocation] = useState(currentUser?.location || '');
  const [region, setRegion] = useState(currentUser?.region || 'North West');
  const [farmSize, setFarmSize] = useState(currentUser?.farmSize ? String(currentUser.farmSize) : '3.5');
  const [businessName, setBusinessName] = useState(currentUser?.businessName || '');

  const handleSave = async () => {
    if (!currentUser) return;
    setSaveError(null);
    setIsSaving(true);
    try {
      const { user: updated } = await api.updateMyProfile({
      fullName,
      phoneNumber,
      location,
      region,
      farmSize: farmSize ? Number(farmSize) : undefined,
      businessName,
      });
      if (onUpdateUser) onUpdateUser(updated);
      setIsEditing(false);
    } catch (error) {
      setSaveError(error instanceof Error ? error.message : 'Failed to save profile.');
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <div id="profile-screen" className="pb-24 pt-3 px-3 sm:px-6 max-w-4xl mx-auto">
      {/* Header Profile Card */}
      <div className="bg-gradient-to-r from-slate-900 via-emerald-950 to-slate-900 text-white rounded-3xl p-6 sm:p-8 shadow-lg mb-6 border border-emerald-900/50 relative overflow-hidden">
        <div className="flex flex-col sm:flex-row items-center sm:items-start gap-5 relative z-10">
          <div className="w-20 h-20 sm:w-24 sm:h-24 rounded-3xl bg-gradient-to-tr from-emerald-500 to-teal-400 text-slate-950 font-black text-3xl flex items-center justify-center shadow-xl shrink-0">
            {currentUser?.fullName?.charAt(0) || 'F'}
          </div>

          <div className="flex-1 text-center sm:text-left">
            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-2 mb-1.5">
              <h1 className="text-xl sm:text-2xl font-black text-white">
                {currentUser?.fullName}
              </h1>
              <span
                className={`px-2.5 py-0.5 rounded-full text-xs font-bold ${
                  isFarmer ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/30' : 'bg-amber-500/20 text-amber-300 border border-amber-500/30'
                }`}
              >
                {isFarmer ? (isEn ? '🌾 Certified Farmer' : '🌾 Agriculteur Certifié') : (isEn ? '🛒 Wholesale Buyer' : '🛒 Grossiste')}
              </span>
            </div>

            <p className="text-xs sm:text-sm text-slate-300 mb-3">
              {currentUser?.businessName || (isFarmer ? 'Tanyi Organic Fields Santa' : 'Grace Commodities Douala')}
            </p>

            <div className="flex flex-wrap items-center justify-center sm:justify-start gap-4 text-xs text-slate-400">
              <span className="flex items-center gap-1.5">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                {currentUser?.location}, {currentUser?.region}
              </span>
              <span className="flex items-center gap-1.5">
                <Phone className="w-3.5 h-3.5 text-emerald-400" />
                {currentUser?.phoneNumber}
              </span>
            </div>
          </div>

          <div className="shrink-0 flex items-center gap-2">
            {!isEditing ? (
              <button
                id="edit-profile-toggle-btn"
                onClick={() => setIsEditing(true)}
                className="px-3.5 py-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-white text-xs font-bold flex items-center gap-1.5 border border-slate-700 transition-colors"
              >
                <Edit3 className="w-3.5 h-3.5" />
                <span>{isEn ? 'Edit Profile' : 'Modifier'}</span>
              </button>
            ) : (
              <button
                id="save-profile-btn"
                onClick={handleSave}
                disabled={isSaving}
                className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-bold flex items-center gap-1.5 shadow-md transition-colors"
              >
                <Check className="w-3.5 h-3.5" />
                <span>{isSaving ? (isEn ? 'Saving…' : 'Enregistrement…') : (isEn ? 'Save' : 'Enregistrer')}</span>
              </button>
            )}
          </div>
        </div>
      </div>

      {saveError && (
        <p className="mb-4 rounded-xl border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
          {saveError}
        </p>
      )}

      {/* Main Details & Farm Settings */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6 mb-6">
        {/* Personal & Contact Details */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
            <UserIcon className="w-4 h-4 text-emerald-600" />
            <span>{isEn ? 'Account Information' : 'Informations du Compte'}</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 font-bold block mb-1">
                {isEn ? 'Full Name' : 'Nom Complet'}
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={fullName}
                  onChange={(e) => setFullName(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              ) : (
                <p className="text-slate-900 font-semibold">{currentUser?.fullName}</p>
              )}
            </div>

            <div>
              <label className="text-slate-400 font-bold block mb-1">
                {isEn ? 'Phone (MoMo / WhatsApp)' : 'Téléphone (MoMo / WhatsApp)'}
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={phoneNumber}
                  onChange={(e) => setPhoneNumber(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              ) : (
                <p className="text-slate-900 font-semibold">{currentUser?.phoneNumber}</p>
              )}
            </div>

            <div>
              <label className="text-slate-400 font-bold block mb-1">
                {isEn ? 'Location / Town' : 'Localité / Ville'}
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={location}
                  onChange={(e) => setLocation(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              ) : (
                <p className="text-slate-900 font-semibold">{currentUser?.location}</p>
              )}
            </div>

            <div>
              <label className="text-slate-400 font-bold block mb-1">
                {isEn ? 'Region' : 'Région'}
              </label>
              {isEditing ? (
                <select
                  value={region}
                  onChange={(e) => setRegion(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                >
                  <option value="North West">North West (Nord-Ouest - Bamenda, Santa)</option>
                  <option value="West">West (Ouest - Bafoussam, Foumbot)</option>
                  <option value="Centre">Centre (Yaoundé, Mbalmayo)</option>
                  <option value="Littoral">Littoral (Douala, Njombé)</option>
                  <option value="South West">South West (Buea, Kumba)</option>
                  <option value="Far North">Far North (Maroua, Kousseri)</option>
                  <option value="North">North (Garoua)</option>
                  <option value="Adamawa">Adamawa (Ngaoundéré)</option>
                  <option value="East">East (Bertoua)</option>
                  <option value="South">South (Ebolowa, Kribi)</option>
                </select>
              ) : (
                <p className="text-slate-900 font-semibold">{currentUser?.region}</p>
              )}
            </div>
          </div>
        </div>

        {/* Agricultural Plot & Crops Profile */}
        <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm space-y-4">
          <h3 className="text-sm font-extrabold text-slate-900 pb-2 border-b border-slate-100 flex items-center gap-2">
            <Tractor className="w-4 h-4 text-emerald-600" />
            <span>{isEn ? 'Farm & Production Overview' : 'Exploitation & Cultures'}</span>
          </h3>

          <div className="space-y-3 text-xs">
            <div>
              <label className="text-slate-400 font-bold block mb-1">
                {isEn ? 'Farm / Business Trade Name' : 'Nom de l’Exploitation'}
              </label>
              {isEditing ? (
                <input
                  type="text"
                  value={businessName}
                  onChange={(e) => setBusinessName(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              ) : (
                <p className="text-slate-900 font-semibold">{currentUser?.businessName || 'FarmGuard Agro Enterprise'}</p>
              )}
            </div>

            <div>
              <label className="text-slate-400 font-bold block mb-1">
                {isEn ? 'Cultivated Farm Size (Hectares)' : 'Superficie Cultivée (Hectares)'}
              </label>
              {isEditing ? (
                <input
                  type="number"
                  value={farmSize}
                  onChange={(e) => setFarmSize(e.target.value)}
                  className="w-full p-2 bg-slate-50 border border-slate-200 rounded-xl font-medium"
                />
              ) : (
                <p className="text-slate-900 font-semibold">{currentUser?.farmSize || '3.5'} Hectares (Ha)</p>
              )}
            </div>

            <div>
              <label className="text-slate-400 font-bold block mb-1">
                {isEn ? 'Primary Harvest Crops' : 'Principales Cultures'}
              </label>
              <div className="flex flex-wrap gap-1.5 mt-1">
                {(currentUser?.mainCrops || ['Irish Potatoes', 'Maize', 'Tomatoes', 'Cassava']).map((crop, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-emerald-100 text-emerald-900 font-bold text-xs"
                  >
                    🌱 {crop}
                  </span>
                ))}
              </div>
            </div>

            <div className="bg-slate-50 p-3 rounded-xl border border-slate-100 flex items-center justify-between">
              <div>
                <span className="font-bold text-slate-800 block">
                  {isEn ? 'Preferred Language' : 'Langue Préférée'}
                </span>
                <span className="text-slate-500 text-[11px]">
                  {language === 'en' ? 'English (Bilingual)' : 'Français (Bilingue)'}
                </span>
              </div>
              <Globe className="w-4 h-4 text-emerald-600" />
            </div>
          </div>
        </div>
      </div>

      {/* Demo Switcher & Session Controls */}
      <div className="bg-white rounded-2xl p-5 border border-slate-200 shadow-sm">
        <h3 className="text-sm font-extrabold text-slate-900 mb-3 flex items-center gap-2">
          <RefreshCw className="w-4 h-4 text-emerald-600" />
          <span>{isEn ? 'Quick Persona / Role Switcher' : 'Changer de Rôle Démo'}</span>
        </h3>
        <p className="text-xs text-slate-500 mb-3">
          {isEn
            ? 'Easily test the app from different Cameroonian user perspectives (Farmer vs Wholesaler Buyer):'
            : 'Testez l’application sous les différents angles (Agriculteur vs Acheteur Grossiste) :'}
        </p>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <button
            id="switch-persona-farmer"
            onClick={() => onSwitchUserDemo && onSwitchUserDemo('farmer')}
            className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-colors ${
              isFarmer
                ? 'bg-emerald-50 border-emerald-500 ring-2 ring-emerald-500/20'
                : 'bg-slate-50 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-emerald-600 text-white flex items-center justify-center font-bold shrink-0">
              🌾
            </div>
            <div>
              <div className="font-extrabold text-xs text-slate-900">
                Farmer Emmanuel Tanyi (Santa, North West)
              </div>
              <div className="text-[11px] text-slate-500">
                {isEn ? 'Features: Crop Doctor, Sales, Expenses, Plant Guide' : 'Agriculteur certifié'}
              </div>
            </div>
          </button>

          <button
            id="switch-persona-buyer"
            onClick={() => onSwitchUserDemo && onSwitchUserDemo('buyer')}
            className={`p-3.5 rounded-2xl border text-left flex items-start gap-3 transition-colors ${
              !isFarmer
                ? 'bg-amber-50 border-amber-500 ring-2 ring-amber-500/20'
                : 'bg-slate-50 border-slate-200 hover:border-slate-300'
            }`}
          >
            <div className="w-9 h-9 rounded-xl bg-amber-500 text-slate-950 flex items-center justify-center font-bold shrink-0">
              🛒
            </div>
            <div>
              <div className="font-extrabold text-xs text-slate-900">
                Mama Grace Wholesale (Sandaga, Douala)
              </div>
              <div className="text-[11px] text-slate-500">
                {isEn ? 'Features: Browse Produce, Bulk Buy Orders, Negotiations' : 'Acheteur Grossiste'}
              </div>
            </div>
          </button>
        </div>

        {onLogout && (
          <div className="mt-5 pt-4 border-t border-slate-100 flex justify-end">
            <button
              id="profile-logout-btn"
              onClick={onLogout}
              className="px-4 py-2 rounded-xl text-xs font-bold text-red-600 hover:bg-red-50 flex items-center gap-1.5 transition-colors"
            >
              <LogOut className="w-4 h-4" />
              <span>{isEn ? 'Log Out' : 'Se Déconnecter'}</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
};
