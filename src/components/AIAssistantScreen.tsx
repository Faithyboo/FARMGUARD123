import React, { useState, useEffect } from 'react';
import {
  BotMessageSquare,
  Send,
  Sparkles,
  ShoppingBag,
  FlaskConical,
  Store,
  Volume2,
  VolumeX,
  Truck,
  TrendingUp,
  HelpCircle,
  Tractor,
  ShoppingCart,
} from 'lucide-react';
import { ChatMessage, Language, User } from '../types/index.js';
import { speakText, stopSpeaking, isSpeechSupported } from '../utils/speech.js';

interface AIAssistantScreenProps {
  onSendMessage: (msg: string) => Promise<{ text: string; suggestedPrompts?: string[] }>;
  lang: Language;
  currentUser?: User;
}

export const AIAssistantScreen: React.FC<AIAssistantScreenProps> = ({
  onSendMessage,
  lang,
  currentUser,
}) => {
  const isEn = lang === 'en';
  const isFarmer = currentUser?.role?.toLowerCase() === 'farmer';
  const [inputMessage, setInputMessage] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [speakingId, setSpeakingId] = useState<string | null>(null);

  const [messages, setMessages] = useState<ChatMessage[]>([]);

  useEffect(() => {
    // Set role-specific greeting
    const welcomeText = isFarmer
      ? isEn
        ? `Hello Farmer ${currentUser?.fullName || 'Tanyi'}! I am your AI Agronomist & Trade Advisor. Ask me about crop diseases, exact knapsack chemical dosages (Ridomil, Mancozeb, Nordox, Karate), nearest Maison du Paysan agro-stores, or how to price your harvest for Douala & Yaoundé buyers!`
        : `Bonjour Planteur ${currentUser?.fullName || 'Tanyi'} ! Je suis votre Conseiller Agronome IA. Posez-moi vos questions sur les maladies des plantes, les dosages de produits phytosanitaires homologués, les magasins Maison du Paysan ou la tarification de vos récoltes !`
      : isEn
      ? `Hello ${currentUser?.fullName || 'Mama Grace'}! I am your AI Commodity & Wholesale Market Advisor. Ask me about prevailing wholesale farm prices across Santa, Foumbot, and Douala Sandaga, sourcing bulk produce, or arranging transport logistics!`
      : `Bonjour ${currentUser?.fullName || 'Mama Grace'} ! Je suis votre Conseiller Commercial en gros. Posez-moi vos questions sur les prix de gros à Santa, Foumbot et Sandaga, l'approvisionnement direct et le transport !`;

    setMessages([
      {
        id: 'welcome-msg',
        sender: 'assistant',
        text: welcomeText,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      },
    ]);
  }, [isFarmer, isEn, currentUser?.fullName]);

  useEffect(() => {
    return () => {
      stopSpeaking();
    };
  }, []);

  const farmerQuickPrompts = [
    {
      icon: FlaskConical,
      textEn: 'What is the dosage of Ridomil Gold for late blight in potatoes?',
      textFr: 'Quel est le dosage de Ridomil Gold pour le mildiou de la pomme de terre ?',
    },
    {
      icon: Store,
      textEn: 'Where is the nearest Maison du Paysan in Bamenda or Santa?',
      textFr: 'Où se trouve la Maison du Paysan la plus proche à Bamenda ou Santa ?',
    },
    {
      icon: ShoppingBag,
      textEn: 'What is the recommended selling price for 50kg potato bags this week?',
      textFr: 'Quel est le prix de vente conseillé pour un sac de 50kg de pomme de terre ?',
    },
    {
      icon: Sparkles,
      textEn: 'What registered insecticide kills Fall Armyworm on maize?',
      textFr: 'Quel insecticide homologué tue la chenille légionnaire sur le maïs ?',
    },
  ];

  const buyerQuickPrompts = [
    {
      icon: TrendingUp,
      textEn: 'What are current wholesale potato prices in Santa vs Marché Sandaga?',
      textFr: 'Quels sont les prix de gros des pommes de terre entre Santa et Sandaga ?',
    },
    {
      icon: ShoppingBag,
      textEn: 'How can I post a buy request for 100 bags of white maize?',
      textFr: 'Comment publier un appel d’achat pour 100 sacs de maïs blanc ?',
    },
    {
      icon: Truck,
      textEn: 'What is the estimated truck transport cost from Foumbot to Douala?',
      textFr: 'Quel est le coût moyen de transport par camion de Foumbot à Douala ?',
    },
    {
      icon: HelpCircle,
      textEn: 'How to verify Grade A Cipira potato quality before buying in bulk?',
      textFr: 'Comment vérifier la qualité Grade A des pommes de terre avant achat en gros ?',
    },
  ];

  const quickPrompts = isFarmer ? farmerQuickPrompts : buyerQuickPrompts;

  const handleToggleSpeak = (msgId: string, text: string) => {
    if (speakingId === msgId) {
      stopSpeaking();
      setSpeakingId(null);
    } else {
      stopSpeaking();
      const started = speakText(text, lang, () => setSpeakingId(null));
      if (started) setSpeakingId(msgId);
    }
  };

  const handleSend = async (textToSend?: string) => {
    const msg = (textToSend || inputMessage).trim();
    if (!msg || isSending) return;

    stopSpeaking();
    setSpeakingId(null);

    const userMsg: ChatMessage = {
      id: `user-${Date.now()}`,
      sender: 'user',
      text: msg,
      timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
    };

    setMessages((prev) => [...prev, userMsg]);
    setInputMessage('');
    setIsSending(true);

    try {
      const response = await onSendMessage(msg);
      const assistantMsg: ChatMessage = {
        id: `assistant-${Date.now()}`,
        sender: 'assistant',
        text: response.text,
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, assistantMsg]);
    } catch (err) {
      console.error(err);
      const errorMsg: ChatMessage = {
        id: `err-${Date.now()}`,
        sender: 'assistant',
        text: isEn
          ? "I apologize, I'm currently unable to reach the agronomy knowledge engine. Please check your network or try again."
          : "Désolé, la connexion au moteur agronomique a échoué. Veuillez réessayer.",
        timestamp: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      };
      setMessages((prev) => [...prev, errorMsg]);
    } finally {
      setIsSending(false);
    }
  };

  return (
    <div id="ai-advisor-screen-container" className="space-y-4 pb-20 max-w-4xl mx-auto">
      {/* Header Banner */}
      <div
        className={`rounded-2xl p-4 sm:p-5 shadow-md text-white ${
          isFarmer
            ? 'bg-gradient-to-r from-emerald-950 via-teal-900 to-emerald-900'
            : 'bg-gradient-to-r from-slate-900 via-amber-950 to-slate-900'
        }`}
      >
        <div className="flex items-center gap-2 text-amber-300 text-xs font-semibold uppercase tracking-wider mb-1">
          {isFarmer ? <Tractor className="w-4 h-4 text-emerald-400" /> : <ShoppingCart className="w-4 h-4 text-amber-400" />}
          <span>
            {isFarmer
              ? isEn
                ? 'Farmer Agronomy & Trade Advisor'
                : 'Conseiller Agronomique du Planteur'
              : isEn
              ? 'Buyer Commodity & Logistics Advisor'
              : 'Conseiller Achat & Logistique'}
          </span>
        </div>
        <h1 className="text-lg sm:text-xl font-bold">
          {isFarmer
            ? isEn
              ? 'AI Plant Doctor & Farm Assistant'
              : 'Assistant IA Cultures & Vente Récoltes'
            : isEn
            ? 'AI Market & Commodity Sourcing Assistant'
            : 'Assistant IA Approvisionnement & Prix'}
        </h1>
        <p className="text-xs text-slate-300 mt-0.5">
          {isFarmer
            ? isEn
              ? 'Instant knapsack chemical dosages, agro-dealer phone numbers, and selling guidance for smallholders.'
              : 'Dosages précis au pulvérisateur, contacts Maison du Paysan et conseils de vente directe.'
            : isEn
            ? 'Wholesale commodity price benchmarks, truck transport estimates, and quality standards in Cameroon.'
            : 'Cotations de prix de gros, transport de marchandises et critères de qualité.'}
        </p>
      </div>

      {/* Quick Question Prompts */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
        {quickPrompts.map((q, idx) => {
          const Icon = q.icon;
          const label = isEn ? q.textEn : q.textFr;
          return (
            <button
              key={idx}
              onClick={() => handleSend(label)}
              className="p-2.5 bg-white hover:bg-emerald-50 border border-slate-200/80 hover:border-emerald-300 rounded-xl text-left transition-all shadow-xs flex items-center gap-2.5 group"
            >
              <div
                className={`w-7 h-7 rounded-lg flex items-center justify-center shrink-0 transition-colors ${
                  isFarmer
                    ? 'bg-emerald-100 text-emerald-800 group-hover:bg-emerald-700 group-hover:text-white'
                    : 'bg-amber-100 text-amber-900 group-hover:bg-amber-600 group-hover:text-white'
                }`}
              >
                <Icon className="w-4 h-4" />
              </div>
              <span className="text-xs text-slate-700 font-medium leading-tight line-clamp-2">
                {label}
              </span>
            </button>
          );
        })}
      </div>

      {/* Chat Messages Log */}
      <div className="bg-white rounded-2xl p-4 shadow-sm border border-slate-200 min-h-[340px] max-h-[500px] overflow-y-auto space-y-3">
        {(messages || []).map((msg) => {
          const isUser = msg.sender === 'user';
          const isSpeakingThis = speakingId === msg.id;

          return (
            <div
              key={msg.id}
              className={`flex flex-col ${isUser ? 'items-end' : 'items-start'} space-y-1`}
            >
              <div className="flex items-center gap-1 text-[10px] text-slate-400 px-1">
                <span>
                  {isUser
                    ? currentUser?.fullName || (isEn ? 'You' : 'Vous')
                    : isFarmer
                    ? isEn
                      ? 'AI Agronomist'
                      : 'Agronome IA'
                    : isEn
                    ? 'AI Market Advisor'
                    : 'Conseiller Commercial'}
                </span>
                <span>•</span>
                <span>{msg.timestamp}</span>
              </div>

              <div
                className={`p-3.5 rounded-2xl max-w-[85%] sm:max-w-[75%] text-xs leading-relaxed ${
                  isUser
                    ? 'bg-emerald-700 text-white rounded-tr-xs'
                    : 'bg-slate-50 text-slate-800 border border-slate-200 rounded-tl-xs'
                }`}
              >
                <div className="whitespace-pre-line">{msg.text}</div>

                {/* Text-to-Speech audio button for AI answers */}
                {!isUser && isSpeechSupported() && (
                  <div className="mt-2.5 pt-2 border-t border-slate-200/80 flex items-center justify-between gap-2">
                    <button
                      onClick={() => handleToggleSpeak(msg.id, msg.text)}
                      className={`inline-flex items-center gap-1 text-[11px] font-semibold px-2 py-1 rounded-lg transition-colors ${
                        isSpeakingThis
                          ? 'bg-amber-100 text-amber-900 font-bold animate-pulse'
                          : 'bg-slate-200/80 hover:bg-slate-300 text-slate-700'
                      }`}
                    >
                      {isSpeakingThis ? (
                        <>
                          <VolumeX className="w-3.5 h-3.5 text-amber-700" />
                          <span>{isEn ? 'Stop Voice' : 'Arrêter Lecture'}</span>
                        </>
                      ) : (
                        <>
                          <Volume2 className="w-3.5 h-3.5 text-emerald-700" />
                          <span>{isEn ? 'Listen (Voice)' : 'Écouter (Audio)'}</span>
                        </>
                      )}
                    </button>
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {isSending && (
          <div className="flex items-center gap-2 p-3 bg-slate-50 border border-slate-200 rounded-2xl text-xs text-slate-500 w-fit">
            <div className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce"></div>
            <div className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce [animation-delay:0.2s]"></div>
            <div className="w-2 h-2 rounded-full bg-emerald-600 animate-bounce [animation-delay:0.4s]"></div>
            <span>
              {isEn ? 'Generating Cameroon agriculture insights...' : 'Recherche des données agricoles...'}
            </span>
          </div>
        )}
      </div>

      {/* Input Box */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleSend();
        }}
        className="flex items-center gap-2"
      >
        <input
          id="ai-advisor-input"
          type="text"
          value={inputMessage}
          onChange={(e) => setInputMessage(e.target.value)}
          placeholder={
            isFarmer
              ? isEn
                ? 'Ask about potato blight, Ridomil dosage, Santa fertilizer, or pricing...'
                : 'Posez une question sur le mildiou, Ridomil, engrais à Santa ou prix...'
              : isEn
              ? 'Ask about Douala Sandaga prices, Foumbot tomatoes, truck logistics...'
              : 'Demandez les prix à Sandaga, tomates de Foumbot, camions...'
          }
          className="flex-1 p-3 bg-white border border-slate-300 rounded-xl text-xs sm:text-sm focus:outline-none focus:ring-2 focus:ring-emerald-600 shadow-sm"
        />
        <button
          type="submit"
          disabled={!inputMessage.trim() || isSending}
          className="p-3 bg-emerald-700 hover:bg-emerald-800 text-white rounded-xl shadow-md transition-colors disabled:opacity-50 flex items-center justify-center shrink-0"
        >
          <Send className="w-5 h-5" />
        </button>
      </form>
    </div>
  );
};
