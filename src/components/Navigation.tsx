import React from 'react';
import {
  ShoppingBag,
  Stethoscope,
  MessageSquareText,
  Package,
  User as UserIcon,
  Wallet,
} from 'lucide-react';
import { Language, User } from '../types/index.js';

interface NavigationProps {
  activeTab: string;
  onTabChange: (tab: string) => void;
  language: Language;
  currentUser?: User;
  unreadInquiriesCount?: number;
  unreadNotificationsCount?: number;
  onOpenVoiceAssistant?: () => void;
  onOpenPostModal?: () => void;
}

export const Navigation: React.FC<NavigationProps> = ({
  activeTab,
  onTabChange,
  language,
  currentUser,
  unreadInquiriesCount = 0,
  unreadNotificationsCount = 0,
}) => {
  const isEn = language === 'en';
  const isFarmer = currentUser?.role?.toLowerCase() === 'farmer';

  // Primary bottom navigation items tailored to the active role
  const primaryNavItems = [
    {
      id: 'marketplace',
      label: isEn ? 'Marketplace' : 'Marché',
      icon: ShoppingBag,
    },
    ...(isFarmer
      ? [
          {
            id: 'cropDoctor',
            label: isEn ? 'Crop Doctor' : 'Docteur Plante',
            icon: Stethoscope,
          },
          {
            id: 'farm',
            label: isEn ? 'Farm' : 'Ferme',
            icon: Wallet,
          },
        ]
      : [
          {
            id: 'orders',
            label: isEn ? 'Orders' : 'Commandes',
            icon: Package,
          },
        ]),
    {
      id: 'inquiries',
      label: isEn ? 'Messages' : 'Messages',
      icon: MessageSquareText,
      badgeCount: unreadInquiriesCount,
    },
    {
      id: 'profile',
      label: isEn ? 'Profile' : 'Profil',
      icon: UserIcon,
    },
  ];

  return (
    <nav
      id="bottom-navigation-bar"
      className="fixed bottom-0 left-0 right-0 z-40 bg-white/96 backdrop-blur-md border-t border-emerald-100 shadow-[0_-8px_28px_rgba(6,78,59,0.10)] px-1.5 sm:px-4 py-1.5 max-w-4xl mx-auto"
    >
      <div className="flex items-center justify-around">
        {primaryNavItems.map((item) => {
          const Icon = item.icon;
          const isActive = activeTab === item.id;
          return (
            <button
              key={item.id}
              id={`nav-btn-${item.id}`}
              onClick={() => onTabChange(item.id)}
              className={`flex flex-col items-center justify-center py-1.5 px-2 sm:px-4 rounded-xl transition-all relative ${
                isActive
                  ? 'text-emerald-700 font-bold scale-105'
                  : 'text-slate-500 hover:text-slate-800 font-medium'
              }`}
            >
              <div className="relative">
                <div
                  className={`p-1.5 rounded-lg transition-colors ${
                    isActive ? 'bg-emerald-100 text-emerald-800 shadow-sm' : 'bg-transparent'
                  }`}
                >
                  <Icon className="w-5 h-5" />
                </div>
                {item.badgeCount && item.badgeCount > 0 ? (
                  <span
                    id={`nav-badge-${item.id}`}
                    className="absolute -top-1 -right-1 bg-amber-500 text-white text-[10px] font-bold w-4 h-4 rounded-full flex items-center justify-center animate-pulse"
                  >
                    {item.badgeCount}
                  </span>
                ) : null}
              </div>
              <span className="text-[10px] sm:text-xs mt-0.5 tracking-tight">
                {item.label}
              </span>
              {isActive && (
                <div className="w-1.5 h-1.5 rounded-full bg-emerald-600 mt-0.5"></div>
              )}
            </button>
          );
        })}
      </div>
    </nav>
  );
};
