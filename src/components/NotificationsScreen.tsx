import React, { useState, useEffect } from 'react';
import {
  Bell,
  CheckCheck,
  AlertTriangle,
  Package,
  CloudRain,
  MessageSquare,
  Sparkles,
  ChevronRight,
  Info,
  Calendar,
} from 'lucide-react';
import { Language, User, AppNotification } from '../types/index.js';
import { api } from '../services/api.js';

interface NotificationsScreenProps {
  language: Language;
  currentUser: User | null;
  onNavigate: (tab: string, modalAction?: string, extraData?: any) => void;
}

export const NotificationsScreen: React.FC<NotificationsScreenProps> = ({
  language,
  currentUser,
  onNavigate,
}) => {
  const isEn = language === 'en';
  const userId = currentUser?.id || 'usr-farmer-tanyi';

  const [notifications, setNotifications] = useState<AppNotification[]>([]);
  const [loading, setLoading] = useState<boolean>(true);

  useEffect(() => {
    fetchNotifications();
  }, [userId]);

  const fetchNotifications = async () => {
    try {
      setLoading(true);
      const res = await api.getNotifications(userId);
      setNotifications(res.notifications || []);
    } catch (err) {
      console.error('Failed to load notifications:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleMarkAsRead = async (id: string, actionUrl?: string) => {
    try {
      await api.markNotificationRead(id);
      setNotifications((prev) =>
        (prev || []).map((n) => (n.id === id ? { ...n, isRead: true } : n))
      );

      if (actionUrl) {
        if (actionUrl.startsWith('/crop-doctor')) {
          onNavigate('cropDoctor');
        } else if (actionUrl.startsWith('/marketplace')) {
          onNavigate('marketplace');
        } else if (actionUrl.startsWith('/orders')) {
          onNavigate('orders');
        } else if (actionUrl.startsWith('/inquiries')) {
          onNavigate('inquiries');
        }
      }
    } catch (err) {
      console.error('Failed to mark read:', err);
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await api.markAllNotificationsRead(userId);
      setNotifications((prev) => (prev || []).map((n) => ({ ...n, isRead: true })));
    } catch (err) {
      console.error('Failed to mark all as read:', err);
    }
  };

  const getIcon = (type: AppNotification['type']) => {
    switch (type) {
      case 'disease_alert':
        return <AlertTriangle className="w-5 h-5 text-red-500" />;
      case 'order_update':
        return <Package className="w-5 h-5 text-blue-500" />;
      case 'weather_warning':
        return <CloudRain className="w-5 h-5 text-amber-500" />;
      case 'inquiry':
        return <MessageSquare className="w-5 h-5 text-purple-500" />;
      default:
        return <Sparkles className="w-5 h-5 text-emerald-500" />;
    }
  };

  return (
    <div id="notifications-screen" className="pb-24 pt-3 px-3 sm:px-6 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 to-slate-800 text-white rounded-3xl p-5 sm:p-6 shadow-lg mb-6 border border-slate-700 flex items-center justify-between">
        <div>
          <div className="flex items-center gap-2 text-emerald-400 text-xs font-bold uppercase tracking-wider mb-1">
            <Bell className="w-4 h-4" />
            <span>{isEn ? 'Farmer Advisory & Alerts' : 'Alertes & Conseils Agricoles'}</span>
          </div>
          <h1 className="text-xl sm:text-2xl font-black text-white">
            {isEn ? 'Notification Center' : 'Centre de Notifications'}
          </h1>
        </div>

        {notifications.some((n) => !n.isRead) && (
          <button
            id="mark-all-read-btn"
            onClick={handleMarkAllRead}
            className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-slate-800 hover:bg-slate-700 text-slate-300 text-xs font-bold transition-colors border border-slate-700"
          >
            <CheckCheck className="w-4 h-4 text-emerald-400" />
            <span className="hidden sm:inline">{isEn ? 'Mark All as Read' : 'Tout marquer comme lu'}</span>
          </button>
        )}
      </div>

      {/* Notifications List */}
      {loading ? (
        <div className="space-y-3">
          {[1, 2, 3, 4].map((n) => (
            <div key={n} className="bg-white rounded-2xl p-4 h-24 animate-pulse border border-slate-200" />
          ))}
        </div>
      ) : notifications.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-6">
          <Bell className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700 mb-1">
            {isEn ? 'No notifications yet' : 'Aucune notification'}
          </h3>
          <p className="text-xs text-slate-500">
            {isEn
              ? 'Weather warnings, disease alerts, and market order notifications will arrive here.'
              : 'Les alertes météo et de maladies apparaîtront ici.'}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {(notifications || []).map((item) => (
            <div
              key={item.id}
              id={`notif-card-${item.id}`}
              onClick={() => handleMarkAsRead(item.id, item.actionUrl)}
              className={`p-4 rounded-2xl border transition-all cursor-pointer flex items-start gap-3.5 ${
                item.isRead
                  ? 'bg-white border-slate-200 hover:border-slate-300'
                  : 'bg-emerald-50/60 border-emerald-300 shadow-sm hover:border-emerald-400'
              }`}
            >
              <div className="w-10 h-10 rounded-xl bg-white shadow-sm flex items-center justify-center shrink-0 border border-slate-100 mt-0.5">
                {getIcon(item.type)}
              </div>

              <div className="flex-1 min-w-0">
                <div className="flex items-center justify-between gap-2 mb-1">
                  <h4 className="text-sm font-extrabold text-slate-900 leading-tight">
                    {isEn ? item.title : item.titleFr || item.title}
                  </h4>
                  {!item.isRead && (
                    <span className="w-2 h-2 rounded-full bg-emerald-500 shrink-0 animate-pulse" />
                  )}
                </div>

                <p className="text-xs text-slate-600 leading-relaxed mb-2">
                  {isEn ? item.message : item.messageFr || item.message}
                </p>

                <div className="flex items-center justify-between text-[11px] text-slate-400">
                  <span className="flex items-center gap-1">
                    <Calendar className="w-3 h-3 text-slate-400" />
                    {new Date(item.createdAt).toLocaleDateString()}
                  </span>
                  {item.actionUrl && (
                    <span className="text-emerald-700 font-bold flex items-center gap-0.5">
                      {isEn ? 'View Details' : 'Voir Détails'} <ChevronRight className="w-3 h-3" />
                    </span>
                  )}
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};
