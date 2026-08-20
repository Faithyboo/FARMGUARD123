import React, { useState } from 'react';
import {
  MessageSquareText,
  Phone,
  MessageCircle,
  CheckCircle2,
  XCircle,
  Send,
  User,
  Tag,
  Clock,
  ArrowRight,
  Filter,
} from 'lucide-react';
import { InquiryMessage, Language, User as UserType } from '../types/index.js';
import { VoiceInputButton } from './VoiceInputButton.js';
import { createWhatsAppUrl } from '../utils/whatsapp.js';

interface InquiriesScreenProps {
  inquiries: InquiryMessage[];
  language: Language;
  currentUser: UserType;
  onUpdateStatus: (id: string, status: InquiryMessage['status']) => Promise<void>;
  onSendReply: (inquiry: Partial<InquiryMessage>) => Promise<void>;
}

export const InquiriesScreen: React.FC<InquiriesScreenProps> = ({
  inquiries,
  language,
  currentUser,
  onUpdateStatus,
  onSendReply,
}) => {
  const isEn = language === 'en';
  const [filterTab, setFilterTab] = useState<'all' | 'received' | 'sent'>('all');
  const [selectedInquiry, setSelectedInquiry] = useState<InquiryMessage | null>(
    (inquiries && inquiries.length > 0) ? inquiries[0] : null
  );
  const [replyText, setReplyText] = useState('');
  const [isSending, setIsSending] = useState(false);

  const filteredInquiries = (inquiries || []).filter((inq) => {
    if (!inq) return false;
    if (filterTab === 'received') return inq.receiverId === currentUser.id;
    if (filterTab === 'sent') return inq.senderId === currentUser.id;
    return true;
  });

  const handleReplySubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedInquiry || !replyText.trim()) return;

    try {
      setIsSending(true);
      await onSendReply({
        listingId: selectedInquiry.listingId,
        listingTitle: selectedInquiry.listingTitle,
        senderId: currentUser.id,
        senderName: currentUser.fullName,
        senderPhone: currentUser.phoneNumber,
        senderRole: currentUser.role,
        receiverId: selectedInquiry.senderId === currentUser.id ? selectedInquiry.receiverId : selectedInquiry.senderId,
        receiverName: selectedInquiry.senderId === currentUser.id ? selectedInquiry.receiverName : selectedInquiry.senderName,
        messageText: replyText,
      });
      setReplyText('');
    } catch (err) {
      console.error(err);
    } finally {
      setIsSending(false);
    }
  };

  const getStatusBadge = (status: InquiryMessage['status']) => {
    switch (status) {
      case 'pending':
        return <span className="bg-amber-100 text-amber-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Pending</span>;
      case 'accepted':
        return <span className="bg-emerald-100 text-emerald-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Accepted</span>;
      case 'declined':
        return <span className="bg-red-100 text-red-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Declined</span>;
      case 'replied':
        return <span className="bg-blue-100 text-blue-800 text-[10px] font-bold px-2 py-0.5 rounded-full">Replied</span>;
    }
  };

  return (
    <div id="inquiries-screen-container" className="space-y-4 pb-20">
      {/* Header */}
      <div className="bg-gradient-to-r from-slate-900 via-slate-800 to-emerald-950 text-white rounded-2xl p-4 sm:p-5 shadow-md">
        <div className="flex items-center gap-2 text-emerald-300 text-xs font-semibold uppercase tracking-wider mb-1">
          <MessageSquareText className="w-4 h-4" />
          <span>{isEn ? 'Buyer & Seller Negotiation Hub' : 'Espace Négociations & Offres'}</span>
        </div>
        <h1 className="text-lg sm:text-xl font-bold">
          {isEn ? 'Direct Marketplace Inquiries & Price Offers' : 'Offres et Discussions Directes'}
        </h1>
        <p className="text-xs text-slate-300 mt-0.5">
          {isEn
            ? 'Manage offers from buyers, restaurants, and fellow farmers.'
            : 'Gérez vos offres de prix et négociez en direct avec les acheteurs et producteurs.'}
        </p>
      </div>

      {/* Filter Tabs */}
      <div className="flex items-center gap-2 bg-white p-1.5 rounded-xl border border-slate-100 shadow-xs">
        <button
          onClick={() => setFilterTab('all')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
            filterTab === 'all' ? 'bg-slate-900 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isEn ? 'All Messages' : 'Tous les Messages'} ({inquiries.length})
        </button>
        <button
          onClick={() => setFilterTab('received')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
            filterTab === 'received' ? 'bg-emerald-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isEn ? 'Received Leads' : 'Offres Reçues'} ({inquiries.filter((i) => i.receiverId === currentUser.id).length})
        </button>
        <button
          onClick={() => setFilterTab('sent')}
          className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition-all ${
            filterTab === 'sent' ? 'bg-blue-700 text-white shadow-xs' : 'text-slate-600 hover:text-slate-900'
          }`}
        >
          {isEn ? 'Sent Offers' : 'Offres Envoyées'} ({inquiries.filter((i) => i.senderId === currentUser.id).length})
        </button>
      </div>

      {/* Two Column Layout: List & Active Thread */}
      <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
        {/* Left: Message Inquiries List */}
        <div className="md:col-span-5 space-y-2">
          {filteredInquiries.length === 0 ? (
            <div className="bg-white rounded-2xl p-6 text-center border border-dashed border-slate-200 text-slate-500 text-xs">
              {isEn ? 'No message threads yet.' : 'Aucun message pour le moment.'}
            </div>
          ) : (
            (filteredInquiries || []).map((inq) => {
              const isSelected = selectedInquiry?.id === inq.id;
              return (
                <div
                  key={inq.id}
                  onClick={() => setSelectedInquiry(inq)}
                  className={`bg-white rounded-2xl p-3.5 border transition-all cursor-pointer space-y-2 ${
                    isSelected
                      ? 'border-emerald-600 ring-2 ring-emerald-100 shadow-sm'
                      : 'border-slate-100 hover:border-slate-300 shadow-xs'
                  }`}
                >
                  <div className="flex items-start justify-between gap-2">
                    <div className="flex items-center gap-2">
                      <div className="w-8 h-8 rounded-full bg-emerald-100 text-emerald-800 font-bold flex items-center justify-center text-xs">
                        {(inq.senderName || 'U').charAt(0)}
                      </div>
                      <div>
                        <div className="font-bold text-slate-900 text-xs">{inq.senderName || 'User'}</div>
                        <div className="text-[10px] text-slate-500">{inq.senderRole || 'Member'}</div>
                      </div>
                    </div>
                    {getStatusBadge(inq.status)}
                  </div>

                  <div className="text-xs font-semibold text-slate-800 line-clamp-1">
                    📦 {inq.listingTitle}
                  </div>

                  {inq.offeredPriceFcfa && (
                    <div className="flex items-center justify-between text-xs bg-slate-50 px-2 py-1 rounded-lg">
                      <span className="text-slate-500">{isEn ? 'Offered:' : 'Offre:'}</span>
                      <span className="font-bold text-emerald-800">
                        {inq.offeredPriceFcfa.toLocaleString()} FCFA
                        {inq.requestedQuantity ? ` (${inq.requestedQuantity} units)` : ''}
                      </span>
                    </div>
                  )}

                  <p className="text-xs text-slate-600 line-clamp-2 leading-relaxed">
                    {inq.messageText}
                  </p>

                  <div className="flex items-center justify-between text-[10px] text-slate-400 pt-1">
                    <span className="flex items-center gap-1">
                      <Clock className="w-3 h-3" />
                      <span>{new Date(inq.createdAt).toLocaleDateString()}</span>
                    </span>
                    <span className="text-emerald-700 font-semibold flex items-center gap-0.5">
                      {isEn ? 'View Thread' : 'Voir'} <ArrowRight className="w-3 h-3" />
                    </span>
                  </div>
                </div>
              );
            })
          )}
        </div>

        {/* Right: Active Conversation & Reply */}
        <div className="md:col-span-7">
          {selectedInquiry ? (
            <div className="bg-white rounded-2xl p-4 sm:p-5 border border-slate-100 shadow-xs space-y-4">
              {/* Header Details */}
              <div className="border-b border-slate-100 pb-3 space-y-2">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <span className="text-[10px] font-bold text-emerald-700 uppercase tracking-wider block">
                      {isEn ? 'Listing Inquiry' : 'Demande d\'information'}
                    </span>
                    <h3 className="text-sm sm:text-base font-bold text-slate-900">
                      {selectedInquiry.listingTitle}
                    </h3>
                  </div>
                  {getStatusBadge(selectedInquiry.status)}
                </div>

                <div className="flex items-center justify-between bg-slate-50 p-2.5 rounded-xl text-xs">
                  <div>
                    <span className="text-slate-500">{isEn ? 'From:' : 'De:'} </span>
                    <span className="font-bold text-slate-800">{selectedInquiry.senderName}</span>
                    <span className="text-slate-500"> ({selectedInquiry.senderRole})</span>
                  </div>
                  {selectedInquiry.offeredPriceFcfa && (
                    <div className="font-black text-emerald-800">
                      {selectedInquiry.offeredPriceFcfa.toLocaleString()} FCFA
                    </div>
                  )}
                </div>
              </div>

              {/* Message Content Bubble */}
              <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl space-y-2">
                <span className="text-[11px] font-semibold text-emerald-900 block">
                  💬 {isEn ? 'Message from buyer/seller:' : 'Message de l\'interlocuteur:'}
                </span>
                <p className="text-xs sm:text-sm text-slate-800 leading-relaxed whitespace-pre-wrap">
                  {selectedInquiry.messageText}
                </p>
                <div className="text-[10px] text-slate-400 text-right">
                  {new Date(selectedInquiry.createdAt).toLocaleString()}
                </div>
              </div>

              {/* Direct Call & WhatsApp Contact */}
              <div className="flex items-center gap-2">
                <a
                  href={`tel:${selectedInquiry.senderPhone}`}
                  className="flex-1 bg-slate-900 hover:bg-slate-800 text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                >
                  <Phone className="w-3.5 h-3.5 text-amber-400" />
                  <span>{isEn ? 'Call' : 'Appeler'} ({selectedInquiry.senderPhone})</span>
                </a>

                <a
                  href={createWhatsAppUrl(
                    selectedInquiry.senderPhone,
                    `Hello ${selectedInquiry.senderName}, replying to your message on FarmGuard regarding "${selectedInquiry.listingTitle}".`
                  )}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="flex-1 bg-[#25D366] hover:bg-[#20bd5a] text-white py-2.5 rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 transition-colors shadow-xs"
                >
                  <MessageCircle className="w-3.5 h-3.5 fill-white text-[#25D366]" />
                  <span>WhatsApp</span>
                </a>
              </div>

              {/* Quick Status Buttons (Accept / Decline) */}
              <div className="flex items-center gap-2 pt-1">
                <button
                  onClick={() => onUpdateStatus(selectedInquiry.id, 'accepted')}
                  className="flex-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-200 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                >
                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
                  <span>{isEn ? 'Accept Offer' : 'Accepter l\'Offre'}</span>
                </button>
                <button
                  onClick={() => onUpdateStatus(selectedInquiry.id, 'declined')}
                  className="flex-1 bg-red-50 hover:bg-red-100 text-red-800 border border-red-200 py-2 rounded-xl text-xs font-bold flex items-center justify-center gap-1 transition-colors"
                >
                  <XCircle className="w-3.5 h-3.5 text-red-600" />
                  <span>{isEn ? 'Decline' : 'Refuser'}</span>
                </button>
              </div>

              {/* Reply Box with Voice to Text */}
              <form onSubmit={handleReplySubmit} className="space-y-2 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <label className="text-xs font-bold text-slate-700">
                    {isEn ? 'Send In-App Reply:' : 'Répondre directement:'}
                  </label>
                  <VoiceInputButton
                    language={language}
                    size="sm"
                    onTranscribed={(text) => setReplyText((prev) => (prev ? `${prev} ${text}` : text))}
                  />
                </div>
                <textarea
                  rows={3}
                  value={replyText}
                  onChange={(e) => setReplyText(e.target.value)}
                  placeholder={
                    isEn
                      ? 'Type or speak your counter-offer or delivery terms...'
                      : 'Écrivez ou dictez votre réponse...'
                  }
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs focus:ring-2 focus:ring-emerald-500 focus:bg-white resize-none"
                />
                <button
                  type="submit"
                  disabled={isSending || !replyText.trim()}
                  className="w-full py-2.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl text-xs font-bold flex items-center justify-center gap-1.5 disabled:opacity-50 shadow-md"
                >
                  <Send className="w-3.5 h-3.5" />
                  <span>{isSending ? (isEn ? 'Sending...' : 'Envoi...') : isEn ? 'Send Reply' : 'Envoyer la Réponse'}</span>
                </button>
              </form>
            </div>
          ) : (
            <div className="bg-white rounded-2xl p-8 border border-dashed border-slate-200 text-center text-slate-400 text-xs">
              {isEn ? 'Select a message thread from the left to view details.' : 'Sélectionnez un message pour voir les détails.'}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
