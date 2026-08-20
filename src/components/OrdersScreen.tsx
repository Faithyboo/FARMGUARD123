import React, { useState, useEffect } from 'react';
import {
  Package,
  Clock,
  CheckCircle,
  Truck,
  XCircle,
  Star,
  Phone,
  MapPin,
  Calendar,
  DollarSign,
  User as UserIcon,
  MessageSquare,
  AlertCircle,
} from 'lucide-react';
import { Language, User, MarketplaceOrder, OrderStatus } from '../types/index.js';
import { api } from '../services/api.js';

interface OrdersScreenProps {
  language: Language;
  currentUser: User | null;
  onNavigateToNegotiation?: (inquiryId?: string) => void;
}

export const OrdersScreen: React.FC<OrdersScreenProps> = ({
  language,
  currentUser,
  onNavigateToNegotiation,
}) => {
  const isEn = language === 'en';
  const isFarmer = currentUser?.role?.toLowerCase() === 'farmer';
  const userId = currentUser?.id || 'usr-farmer-tanyi';

  const [orders, setOrders] = useState<MarketplaceOrder[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [selectedStatus, setSelectedStatus] = useState<string>('all');

  // Review Modal state
  const [reviewOrderId, setReviewOrderId] = useState<string | null>(null);
  const [reviewRating, setReviewRating] = useState<number>(5);
  const [reviewComment, setReviewComment] = useState<string>('');

  useEffect(() => {
    fetchOrders();
  }, [userId]);

  const fetchOrders = async () => {
    try {
      setLoading(true);
      const res = await api.getOrders(userId);
      setOrders(res.orders || []);
    } catch (err) {
      console.error('Failed to load orders:', err);
    } finally {
      setLoading(false);
    }
  };

  const handleStatusChange = async (orderId: string, newStatus: OrderStatus) => {
    try {
      await api.updateOrderStatus(orderId, newStatus);
      fetchOrders();
    } catch (err) {
      console.error('Failed to update status:', err);
    }
  };

  const handleSubmitReview = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!reviewOrderId) return;
    try {
      await api.reviewOrder(reviewOrderId, reviewRating, reviewComment);
      setReviewOrderId(null);
      setReviewComment('');
      fetchOrders();
    } catch (err) {
      console.error('Failed to submit review:', err);
    }
  };

  const filteredOrders = (orders || []).filter((o) => {
    if (!o) return false;
    if (selectedStatus === 'all') return true;
    return o.status === selectedStatus;
  });

  const getStatusBadge = (status: OrderStatus) => {
    switch (status) {
      case 'pending':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 text-amber-800 border border-amber-200">
            <Clock className="w-3.5 h-3.5" />
            {isEn ? 'Pending Confirmation' : 'En Attente'}
          </span>
        );
      case 'confirmed':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-blue-100 text-blue-800 border border-blue-200">
            <CheckCircle className="w-3.5 h-3.5" />
            {isEn ? 'Confirmed' : 'Confirmé'}
          </span>
        );
      case 'shipped':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-purple-100 text-purple-800 border border-purple-200">
            <Truck className="w-3.5 h-3.5" />
            {isEn ? 'In Transit / Shipped' : 'En Transit'}
          </span>
        );
      case 'delivered':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 text-emerald-800 border border-emerald-200">
            <CheckCircle className="w-3.5 h-3.5" />
            {isEn ? 'Delivered & Completed' : 'Livré & Terminé'}
          </span>
        );
      case 'cancelled':
        return (
          <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-bold bg-red-100 text-red-800 border border-red-200">
            <XCircle className="w-3.5 h-3.5" />
            {isEn ? 'Cancelled' : 'Annulé'}
          </span>
        );
    }
  };

  return (
    <div id="orders-screen" className="pb-24 pt-3 px-3 sm:px-6 max-w-5xl mx-auto">
      {/* Header Banner */}
      <div className="bg-gradient-to-r from-slate-900 via-teal-950 to-slate-900 text-white rounded-3xl p-5 sm:p-7 shadow-lg mb-6 border border-teal-900/40">
        <div className="flex items-center gap-2 text-teal-400 text-xs font-bold uppercase tracking-wider mb-2">
          <Package className="w-4 h-4" />
          <span>{isEn ? 'Marketplace Orders & Dispatch' : 'Commandes & Expéditions Marché'}</span>
        </div>
        <h1 className="text-xl sm:text-2xl font-black text-white mb-1">
          {isEn ? 'Order Tracking & Delivery' : 'Suivi des Commandes & Livraisons'}
        </h1>
        <p className="text-slate-300 text-xs sm:text-sm max-w-2xl">
          {isEn
            ? 'Track farm harvest orders from buyer checkout, farm packaging, dispatch transport, to final delivery and farmer payout.'
            : 'Suivez les commandes de récolte depuis l’achat, la préparation, l’expédition jusqu’à la livraison finale.'}
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-3 mb-4 scrollbar-none">
        {['all', 'pending', 'confirmed', 'shipped', 'delivered', 'cancelled'].map((status) => (
          <button
            key={status}
            id={`filter-order-status-${status}`}
            onClick={() => setSelectedStatus(status)}
            className={`px-3.5 py-1.5 rounded-xl text-xs font-bold whitespace-nowrap transition-colors ${
              selectedStatus === status
                ? 'bg-slate-900 text-white shadow-sm'
                : 'bg-white text-slate-600 hover:bg-slate-100 border border-slate-200'
            }`}
          >
            {status === 'all'
              ? isEn
                ? `All Orders (${orders.length})`
                : `Toutes (${orders.length})`
              : status.toUpperCase()}
          </button>
        ))}
      </div>

      {/* Orders List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((n) => (
            <div key={n} className="bg-white rounded-2xl p-5 h-40 animate-pulse border border-slate-200" />
          ))}
        </div>
      ) : filteredOrders.length === 0 ? (
        <div className="text-center py-12 bg-white rounded-2xl border border-slate-200 p-6">
          <Package className="w-12 h-12 text-slate-300 mx-auto mb-3" />
          <h3 className="text-base font-bold text-slate-700 mb-1">
            {isEn ? 'No orders in this category' : 'Aucune commande dans cette catégorie'}
          </h3>
          <p className="text-xs text-slate-500">
            {isEn
              ? 'New orders placed from the marketplace will appear here.'
              : 'Les nouvelles commandes passées sur le marché apparaîtront ici.'}
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {(filteredOrders || []).map((order) => {
            const isUserTheBuyer = order.buyerId === userId;
            const isUserTheSeller = order.sellerId === userId;

            return (
              <div
                key={order.id}
                id={`order-card-${order.id}`}
                className="bg-white rounded-2xl border border-slate-200 shadow-sm p-4 sm:p-5 hover:border-slate-300 transition-all"
              >
                {/* Top Row: Order ID, Date, Status */}
                <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
                  <div className="flex items-center gap-2">
                    <span className="font-mono text-xs font-black text-slate-900 bg-slate-100 px-2 py-1 rounded-lg">
                      #{order.id}
                    </span>
                    <span className="text-xs text-slate-500 flex items-center gap-1">
                      <Calendar className="w-3.5 h-3.5 text-slate-400" />
                      {new Date(order.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                  <div>{getStatusBadge(order.status)}</div>
                </div>

                {/* Main Details */}
                <div className="py-3 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <h3 className="text-base font-extrabold text-slate-900 mb-1">
                      {order.listingTitle}
                    </h3>
                    <div className="text-xs text-slate-600 space-y-1">
                      <p>
                        <strong className="font-bold">{isEn ? 'Quantity:' : 'Quantité:'}</strong> {order.quantity} {order.unit}
                      </p>
                      <p>
                        <strong className="font-bold">{isEn ? 'Delivery:' : 'Livraison:'}</strong> {order.deliveryOption === 'pickup' ? (isEn ? 'Farm Gate Pickup' : 'Retrait à la ferme') : (isEn ? 'Direct Logistics Delivery' : 'Livraison directe')}
                        {order.deliveryAddress ? ` (${order.deliveryAddress})` : ''}
                      </p>
                      <p>
                        <strong className="font-bold">{isEn ? 'Payment Mode:' : 'Paiement:'}</strong> {order.paymentMethod.replace(/_/g, ' ')}
                      </p>
                    </div>
                  </div>

                  {/* Counterparty info & Total Amount */}
                  <div className="flex flex-col justify-between sm:items-end">
                    <div className="sm:text-right">
                      <div className="text-xs text-slate-500 font-medium">
                        {isUserTheSeller
                          ? isEn ? 'Buyer Information' : 'Informations Acheteur'
                          : isEn ? 'Farmer / Seller' : 'Agriculteur / Vendeur'}
                      </div>
                      <div className="font-bold text-xs text-slate-900 flex items-center sm:justify-end gap-1.5 mt-0.5">
                        <UserIcon className="w-3.5 h-3.5 text-slate-400" />
                        <span>{isUserTheSeller ? order.buyerName : order.sellerName}</span>
                      </div>
                      <a
                        href={`tel:${isUserTheSeller ? order.buyerPhone : order.sellerPhone}`}
                        className="inline-flex items-center gap-1 text-xs font-bold text-emerald-700 hover:text-emerald-800 mt-1"
                      >
                        <Phone className="w-3 h-3" />
                        <span>{isUserTheSeller ? order.buyerPhone : order.sellerPhone}</span>
                      </a>
                    </div>

                    <div className="sm:text-right mt-3">
                      <div className="text-[11px] text-slate-400 uppercase font-bold tracking-wider">
                        {isEn ? 'Total Order Value' : 'Montant Total'}
                      </div>
                      <div className="text-lg font-black text-emerald-700">
                        {order.totalPriceFcfa.toLocaleString()} FCFA
                      </div>
                    </div>
                  </div>
                </div>

                {/* Rating / Review if present */}
                {order.rating && (
                  <div className="bg-amber-50 rounded-xl p-3 border border-amber-200 mt-2 flex items-start gap-2">
                    <div className="flex items-center text-amber-500 shrink-0">
                      {[...Array(5)].map((_, i) => (
                        <Star
                          key={i}
                          className={`w-3.5 h-3.5 ${
                            i < order.rating! ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                          }`}
                        />
                      ))}
                    </div>
                    <p className="text-xs text-amber-900 italic">
                      "{order.reviewComment || (isEn ? 'Satisfied with order quality' : 'Satisfait de la commande')}"
                    </p>
                  </div>
                )}

                {/* Actions Row */}
                <div className="pt-3 border-t border-slate-100 flex flex-wrap items-center justify-between gap-2 mt-2">
                  <div className="flex items-center gap-2">
                    {order.status === 'pending' && (
                      <span className="text-xs text-slate-500">
                        {isUserTheSeller
                          ? isEn ? 'Confirm this harvest order to prepare packaging' : 'Confirmez la commande'
                          : isEn ? 'Awaiting farmer harvest preparation' : 'En attente de l’agriculteur'}
                      </span>
                    )}
                  </div>

                  <div className="flex items-center gap-2">
                    {/* Seller action status controls */}
                    {order.status === 'pending' && (
                      <button
                        id={`confirm-order-${order.id}`}
                        onClick={() => handleStatusChange(order.id, 'confirmed')}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-blue-600 hover:bg-blue-500 text-white shadow-sm"
                      >
                        {isEn ? 'Confirm Order' : 'Confirmer la Commande'}
                      </button>
                    )}

                    {order.status === 'confirmed' && (
                      <button
                        id={`ship-order-${order.id}`}
                        onClick={() => handleStatusChange(order.id, 'shipped')}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-purple-600 hover:bg-purple-500 text-white shadow-sm"
                      >
                        {isEn ? 'Mark as Shipped / Dispatched' : 'Marquer comme Expédié'}
                      </button>
                    )}

                    {order.status === 'shipped' && (
                      <button
                        id={`deliver-order-${order.id}`}
                        onClick={() => handleStatusChange(order.id, 'delivered')}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-emerald-600 hover:bg-emerald-500 text-white shadow-sm"
                      >
                        {isEn ? 'Confirm Delivered' : 'Confirmer Livré'}
                      </button>
                    )}

                    {/* Buyer review trigger */}
                    {order.status === 'delivered' && !order.rating && (
                      <button
                        id={`rate-order-${order.id}`}
                        onClick={() => setReviewOrderId(order.id)}
                        className="px-3 py-1.5 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-sm flex items-center gap-1"
                      >
                        <Star className="w-3.5 h-3.5 fill-slate-950" />
                        <span>{isEn ? 'Rate & Review' : 'Laisser un Avis'}</span>
                      </button>
                    )}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Review Modal */}
      {reviewOrderId && (
        <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-sm flex items-center justify-center p-3 sm:p-4">
          <div className="bg-white rounded-3xl w-full max-w-md p-5 sm:p-6 shadow-2xl border border-slate-200">
            <h3 className="text-lg font-black text-slate-900 mb-1">
              {isEn ? 'Rate Harvest Quality' : 'Évaluer la Qualité de Récolte'}
            </h3>
            <p className="text-xs text-slate-500 mb-4">
              {isEn
                ? 'Help other buyers by rating the quality of produce and seller punctuality.'
                : 'Aidez la communauté en notant la qualité des produits et la ponctualité.'}
            </p>

            <form onSubmit={handleSubmitReview} className="space-y-4">
              <div>
                <label className="text-xs font-bold text-slate-700 block mb-2">
                  {isEn ? 'Rating (1 to 5 Stars)' : 'Note (1 à 5 Étoiles)'}
                </label>
                <div className="flex items-center gap-2">
                  {[1, 2, 3, 4, 5].map((star) => (
                    <button
                      key={star}
                      type="button"
                      onClick={() => setReviewRating(star)}
                      className="p-1 text-amber-400 hover:scale-110 transition-transform"
                    >
                      <Star
                        className={`w-7 h-7 ${
                          star <= reviewRating ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                        }`}
                      />
                    </button>
                  ))}
                  <span className="text-xs font-bold text-slate-700 ml-2">
                    {reviewRating} / 5
                  </span>
                </div>
              </div>

              <div>
                <label className="text-xs font-bold text-slate-700 block mb-1">
                  {isEn ? 'Your Feedback' : 'Votre Commentaire'}
                </label>
                <textarea
                  rows={3}
                  placeholder={
                    isEn
                      ? 'e.g. Excellent fresh potatoes from Santa farm. Prompt delivery!'
                      : 'ex. Pommes de terre très fraîches, bien calibrées. Livraison rapide !'
                  }
                  value={reviewComment}
                  onChange={(e) => setReviewComment(e.target.value)}
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl p-2.5 text-xs text-slate-800 focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setReviewOrderId(null)}
                  className="px-4 py-2 rounded-xl text-xs font-bold text-slate-600 hover:bg-slate-100"
                >
                  {isEn ? 'Cancel' : 'Annuler'}
                </button>
                <button
                  id="submit-review-btn"
                  type="submit"
                  className="px-5 py-2 rounded-xl text-xs font-bold bg-amber-500 hover:bg-amber-400 text-slate-950 shadow-md font-bold"
                >
                  {isEn ? 'Submit Review' : 'Publier l’Avis'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
};
