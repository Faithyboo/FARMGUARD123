import React, { useState } from 'react';
import {
  Globe,
  Tractor,
  ShoppingCart,
  ChevronDown,
  LogOut,
  User as UserIcon,
  ShieldCheck,
  MapPin,
  Phone,
  Bell,
  Package,
  Users,
  Award,
} from 'lucide-react';
import { Language, User } from '../types/index.js';
import { FarmGuardLogo } from './FarmGuardLogo.js';

interface HeaderProps {
  user: User | null;
  onLogout?: () => void;
  lang: Language;
  onToggleLang: () => void;
  unreadInquiriesCount?: number;
  unreadNotificationsCount?: number;
  onNavigateTab: (tab: string) => void;
  onSwitchRole?: (role: 'farmer' | 'buyer') => void;
}

export const Header: React.FC<HeaderProps> = ({
  user,
  onLogout,
  lang,
  onToggleLang,
  unreadInquiriesCount = 0,
  unreadNotificationsCount = 0,
  onNavigateTab,
  onSwitchRole,
}) => {
  const isEn = lang === 'en';
  const isFarmer = user?.role?.toLowerCase() === 'farmer';
  const [showUserMenu, setShowUserMenu] = useState(false);

  const handleToggleRole = () => {
    if (onSwitchRole) {
      onSwitchRole(isFarmer ? 'buyer' : 'farmer');
    }
  };

  return (
    <header
      id="app-top-header"
      className="bg-emerald-950 text-white shadow-sm sticky top-0 z-30 px-3 py-2.5 sm:px-6 border-b border-emerald-900"
    >
      <div className="max-w-5xl mx-auto flex items-center justify-between gap-3">
        {/* Brand & Logo */}
        <div
          onClick={() => onNavigateTab('marketplace')}
          className="flex items-center gap-2.5 cursor-pointer"
        >
          <FarmGuardLogo className="w-9 h-9 rounded-xl shadow-md shrink-0" />
          <div>
            <div className="flex items-center gap-1.5 leading-none">
              <span className="font-extrabold text-sm sm:text-base tracking-tight text-white">
                FarmGuard
              </span>
            </div>
            <p className="text-[11px] text-slate-400 font-medium hidden sm:block mt-0.5">
              {isEn ? 'Grow smarter. Trade better.' : 'Cultivez mieux. Vendez mieux.'}
            </p>
          </div>
        </div>

        {/* Center Mode Switch Pill (Farmer vs Buyer) */}
        {onSwitchRole && (
          <div className="flex items-center bg-slate-800/90 border border-slate-700/80 p-0.5 rounded-xl shadow-inner text-xs">
            <button
              id="header-switch-farmer-btn"
              onClick={() => onSwitchRole('farmer')}
              title={isEn ? 'Switch to Farmer Mode (Sell Harvest & Plant Doctor)' : 'Mode Agriculteur (Vente & Docteur Plante)'}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold transition-all ${
                isFarmer
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <Tractor className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">{isEn ? 'Farmer' : 'Agriculteur'}</span>
            </button>

            <button
              id="header-switch-buyer-btn"
              onClick={() => onSwitchRole('buyer')}
              title={isEn ? 'Switch to Buyer Mode (Source & Buy Produce)' : 'Mode Acheteur (Achat & Demandes)'}
              className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg font-bold transition-all ${
                !isFarmer
                  ? 'bg-amber-500 text-slate-950 shadow-sm'
                  : 'text-slate-400 hover:text-slate-200'
              }`}
            >
              <ShoppingCart className="w-3.5 h-3.5" />
              <span className="hidden xs:inline">{isEn ? 'Buyer' : 'Acheteur'}</span>
            </button>
          </div>
        )}

        {/* User Account Pill & Actions */}
        <div className="flex items-center gap-2">
          {/* Notifications Center Bell */}
          <button
            id="header-notifications-btn"
            onClick={() => onNavigateTab('notifications')}
            title={isEn ? 'Notifications & Alerts' : 'Notifications & Alertes'}
            className="relative p-2 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 transition-colors border border-slate-700"
          >
            <Bell className="w-4 h-4" />
            {unreadNotificationsCount > 0 && (
              <span
                id="header-notifications-badge"
                className="absolute -top-1 -right-1 bg-red-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse"
              >
                {unreadNotificationsCount}
              </span>
            )}
          </button>

          {/* User Profile Pill & Dropdown */}
          {user && (
            <div className="relative">
              <button
                id="header-user-profile-menu-btn"
                onClick={() => setShowUserMenu(!showUserMenu)}
                className="flex items-center gap-2 bg-slate-800 hover:bg-slate-750 border border-slate-700/80 rounded-xl px-2.5 py-1.5 text-xs transition-colors"
              >
                <div
                  className={`w-6 h-6 rounded-lg font-bold text-xs flex items-center justify-center ${
                    isFarmer ? 'bg-emerald-500 text-slate-950' : 'bg-amber-400 text-slate-950'
                  }`}
                >
                  {(user?.fullName || 'User').charAt(0).toUpperCase()}
                </div>

                <div className="text-left leading-tight hidden md:block max-w-[110px]">
                  <span className="font-semibold text-slate-200 text-xs block truncate">
                    {user?.fullName || 'FarmGuard User'}
                  </span>
                  <span className={`text-[10px] font-bold block ${isFarmer ? 'text-emerald-400' : 'text-amber-400'}`}>
                    {isFarmer ? (isEn ? '🌾 Farmer' : '🌾 Agriculteur') : (isEn ? '🛒 Buyer' : '🛒 Acheteur')}
                  </span>
                </div>

                <ChevronDown className="w-3.5 h-3.5 text-slate-400 ml-0.5" />
              </button>

              {/* Profile Dropdown */}
              {showUserMenu && (
                <div
                  className="absolute right-0 mt-2 w-64 bg-slate-800 text-slate-100 rounded-2xl shadow-2xl border border-slate-700 py-2 z-50 text-xs animate-in fade-in"
                  onClick={() => setShowUserMenu(false)}
                >
                  <div className="px-3.5 py-2.5 border-b border-slate-700/70">
                    <div className="font-bold text-white text-sm truncate">{user.fullName}</div>
                    <div className="text-slate-400 text-[11px] flex items-center gap-1 mt-0.5">
                      <Phone className="w-3 h-3 text-slate-500" />
                      <span>{user.phoneNumber || user.email}</span>
                    </div>
                    <div className="text-slate-400 text-[11px] flex items-center gap-1 mt-0.5">
                      <MapPin className="w-3 h-3 text-slate-500" />
                      <span className="truncate">{user.location} ({user.region})</span>
                    </div>

                    {/* Role Switcher in Menu */}
                    <div className="mt-2 pt-2 border-t border-slate-700/60">
                      <button
                        onClick={handleToggleRole}
                        className="w-full py-1.5 px-2 bg-slate-700/80 hover:bg-slate-700 rounded-lg text-emerald-300 font-bold flex items-center justify-between text-[11px] transition-colors"
                      >
                        <span>{isEn ? 'Active Mode:' : 'Mode Actuel:'}</span>
                        <span className={`px-2 py-0.5 rounded font-extrabold ${isFarmer ? 'bg-emerald-600 text-white' : 'bg-amber-400 text-slate-950'}`}>
                          {isFarmer ? '🌾 Farmer' : '🛒 Buyer'}
                        </span>
                      </button>
                    </div>
                  </div>

                  <div className="p-1 space-y-0.5 border-b border-slate-700/70">
                    <button
                      id="menu-btn-profile"
                      onClick={() => onNavigateTab('profile')}
                      className="w-full text-left px-3 py-2 hover:bg-slate-700/70 text-slate-200 font-semibold rounded-xl flex items-center gap-2 transition-colors"
                    >
                      <UserIcon className="w-4 h-4 text-emerald-400" />
                      <span>{isEn ? 'Profile & Account Settings' : 'Profil & Paramètres'}</span>
                    </button>

                    <button
                      id="menu-btn-orders"
                      onClick={() => onNavigateTab('orders')}
                      className="w-full text-left px-3 py-2 hover:bg-slate-700/70 text-slate-200 font-semibold rounded-xl flex items-center gap-2 transition-colors"
                    >
                      <Package className="w-4 h-4 text-blue-400" />
                      <span>{isEn ? 'Orders & Shipments' : 'Commandes & Expéditions'}</span>
                    </button>
                  </div>

                  <div className="p-1">
                    {onLogout && (
                      <button
                        id="menu-btn-logout"
                        onClick={onLogout}
                        className="w-full text-left px-3 py-2 hover:bg-red-950/60 text-red-400 font-semibold rounded-xl flex items-center gap-2 transition-colors"
                      >
                        <LogOut className="w-4 h-4 text-red-400" />
                        <span>{isEn ? 'Log Out' : 'Se Déconnecter'}</span>
                      </button>
                    )}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Language Switcher */}
          <button
            id="btn-header-toggle-lang"
            onClick={onToggleLang}
            title={isEn ? 'Switch to French' : 'Passer en Anglais'}
            className="flex items-center gap-1 text-xs px-2.5 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 border border-slate-700 font-bold transition-colors"
          >
            <Globe className="w-3.5 h-3.5 text-amber-400" />
            <span>{lang.toUpperCase()}</span>
          </button>
        </div>
      </div>
    </header>
  );
};
