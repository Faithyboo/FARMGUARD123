import React, { useState, useEffect, useRef } from 'react';
import {
  Mic,
  MicOff,
  Volume2,
  VolumeX,
  X,
  Sparkles,
  ArrowRight,
  CheckCircle,
  HelpCircle,
  Stethoscope,
  BookOpen,
  DollarSign,
  TrendingUp,
  ShoppingBag,
  Users,
} from 'lucide-react';
import { Language, User, VoiceIntentResult } from '../types/index.js';
import { api } from '../services/api.js';

interface VoiceAssistantModalProps {
  isOpen: boolean;
  onClose: () => void;
  language: Language;
  currentUser: User | null;
  onNavigateTab: (tab: string, modalAction?: string, extraData?: any) => void;
}

export const VoiceAssistantModal: React.FC<VoiceAssistantModalProps> = ({
  isOpen,
  onClose,
  language,
  currentUser,
  onNavigateTab,
}) => {
  const isEn = language === 'en';
  const [isListening, setIsListening] = useState(false);
  const [transcript, setTranscript] = useState('');
  const [isProcessing, setIsProcessing] = useState(false);
  const [result, setResult] = useState<VoiceIntentResult | null>(null);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);

  const recognitionRef = useRef<any>(null);

  useEffect(() => {
    if (!isOpen) {
      handleStopListening();
      if (window.speechSynthesis) {
        window.speechSynthesis.cancel();
      }
      setIsSpeaking(false);
      setTranscript('');
      setResult(null);
      setErrorMsg(null);
    } else {
      // Auto-start listening on open
      startListening();
    }
  }, [isOpen]);

  const speakText = (text: string) => {
    if (!('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();

    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = language === 'fr' ? 'fr-FR' : 'en-US';
    utterance.rate = 0.95;
    utterance.pitch = 1.0;

    utterance.onstart = () => setIsSpeaking(true);
    utterance.onend = () => setIsSpeaking(false);
    utterance.onerror = () => setIsSpeaking(false);

    window.speechSynthesis.speak(utterance);
  };

  const startListening = () => {
    setErrorMsg(null);
    setResult(null);
    setTranscript('');

    const SpeechRecognition =
      (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

    if (!SpeechRecognition) {
      setErrorMsg(
        isEn
          ? 'Voice recognition not natively supported in this browser. You can tap any sample command below!'
          : 'Reconnaissance vocale non supportée. Vous pouvez appuyer sur les commandes types ci-dessous !'
      );
      setIsListening(false);
      return;
    }

    try {
      const recognition = new SpeechRecognition();
      recognition.continuous = false;
      recognition.interimResults = true;
      recognition.lang = language === 'fr' ? 'fr-FR' : 'en-US';

      recognition.onstart = () => {
        setIsListening(true);
      };

      recognition.onresult = (event: any) => {
        let current = '';
        for (let i = 0; i < event.results.length; i++) {
          current += event.results[i][0].transcript;
        }
        setTranscript(current);
      };

      recognition.onerror = (event: any) => {
        console.warn('Speech recognition error:', event.error);
        setIsListening(false);
        if (event.error !== 'no-speech') {
          setErrorMsg(isEn ? 'Could not capture microphone audio. Tap a sample voice command below.' : 'Microphone non accessible.');
        }
      };

      recognition.onend = () => {
        setIsListening(false);
      };

      recognitionRef.current = recognition;
      recognition.start();
    } catch (err: any) {
      console.warn('Failed to start speech recognition:', err);
      setIsListening(false);
    }
  };

  const handleStopListening = () => {
    if (recognitionRef.current) {
      try {
        recognitionRef.current.stop();
      } catch (e) {}
    }
    setIsListening(false);
  };

  const processQuery = async (queryText: string) => {
    if (!queryText.trim()) return;
    handleStopListening();
    setIsProcessing(true);
    setErrorMsg(null);

    try {
      const res = await api.extractVoiceIntent(queryText, {
        role: currentUser?.role || 'farmer',
        region: currentUser?.region || 'North West',
        name: currentUser?.fullName || 'Farmer',
      });

      setResult(res);
      speakText(res.responseText);
    } catch (err: any) {
      console.error('Intent processing error:', err);
      setErrorMsg(isEn ? 'Failed to process query. Please try again.' : 'Erreur de traitement.');
    } finally {
      setIsProcessing(false);
    }
  };

  const handleExecuteAction = () => {
    if (!result) return;
    onClose();
    if (window.speechSynthesis) {
      window.speechSynthesis.cancel();
    }
    onNavigateTab(result.actionTab, result.actionModal, result.extractedData);
  };

  const sampleCommands = [
    {
      labelEn: 'Check leaf disease on my tomato',
      labelFr: 'Diagnostiquer la maladie sur ma tomate',
      icon: Stethoscope,
      query: isEn ? 'Check leaf disease on my tomato' : 'Diagnostiquer la maladie sur ma tomate',
    },
    {
      labelEn: 'I spent 45,000 FCFA on fertilizer',
      labelFr: 'J’ai dépensé 45 000 FCFA en engrais',
      icon: DollarSign,
      query: isEn ? 'I spent 45,000 FCFA on fertilizer' : 'J’ai dépensé 45000 FCFA en engrais',
    },
    {
      labelEn: 'I sold 50 bags of potatoes for 1,100,000 FCFA',
      labelFr: 'J’ai vendu 50 sacs de pommes de terre à 1 100 000 FCFA',
      icon: TrendingUp,
      query: isEn ? 'I sold 50 bags of potatoes for 1100000 FCFA' : 'J’ai vendu 50 sacs de pommes de terre pour 1100000 FCFA',
    },
    {
      labelEn: 'How to plant cassava and best spacing?',
      labelFr: 'Comment planter le manioc et espacement ?',
      icon: BookOpen,
      query: isEn ? 'How to plant cassava and best spacing' : 'Comment planter le manioc et quel espacement',
    },
    {
      labelEn: 'I want to sell 100 bags of Irish Potatoes',
      labelFr: 'Je veux vendre 100 sacs de pommes de terre',
      icon: ShoppingBag,
      query: isEn ? 'I want to sell 100 bags of Irish Potatoes' : 'Je veux vendre 100 sacs de pommes de terre',
    },
    {
      labelEn: 'Connect me with Dr. Forcha agronomist',
      labelFr: 'Contacter l’agronome Dr. Forcha',
      icon: Users,
      query: isEn ? 'Connect me with Dr. Forcha agronomist' : 'Contacter l’agronome Dr Forcha',
    },
  ];

  if (!isOpen) return null;

  return (
    <div
      id="voice-assistant-modal-backdrop"
      className="fixed inset-0 z-50 bg-slate-950/80 backdrop-blur-sm flex items-end sm:items-center justify-center p-0 sm:p-4 animate-in fade-in"
    >
      <div
        id="voice-assistant-card"
        className="bg-slate-900 text-white w-full sm:max-w-lg rounded-t-3xl sm:rounded-3xl border border-slate-700 shadow-2xl p-5 sm:p-6 max-h-[90vh] overflow-y-auto"
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-3 border-b border-slate-800">
          <div className="flex items-center gap-2">
            <div className="w-8 h-8 rounded-full bg-emerald-500/20 text-emerald-400 flex items-center justify-center border border-emerald-500/30">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h2 className="font-extrabold text-base sm:text-lg text-white">
                {isEn ? 'FarmGuard Voice Assistant' : 'Assistant Vocal FarmGuard'}
              </h2>
              <p className="text-xs text-slate-400">
                {isEn ? 'Speak naturally in English or French' : 'Parlez naturellement en français ou anglais'}
              </p>
            </div>
          </div>
          <button
            id="voice-modal-close-btn"
            onClick={onClose}
            className="p-1.5 rounded-full bg-slate-800 hover:bg-slate-700 text-slate-400 hover:text-white transition-colors"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Center Mic Visualizer */}
        <div className="my-6 flex flex-col items-center justify-center text-center">
          <div className="relative">
            {isListening && (
              <div className="absolute inset-0 rounded-full bg-emerald-500/30 animate-ping"></div>
            )}
            <button
              id="voice-modal-mic-toggle"
              onClick={isListening ? handleStopListening : startListening}
              className={`w-20 h-20 rounded-full flex items-center justify-center shadow-lg transition-all transform hover:scale-105 active:scale-95 z-10 relative ${
                isListening
                  ? 'bg-gradient-to-tr from-red-600 to-rose-500 text-white ring-4 ring-red-500/30'
                  : 'bg-gradient-to-tr from-emerald-600 to-teal-500 text-white ring-4 ring-emerald-500/30'
              }`}
            >
              {isListening ? (
                <Mic className="w-9 h-9 animate-pulse" />
              ) : (
                <MicOff className="w-9 h-9 opacity-80" />
              )}
            </button>
          </div>

          <p className="mt-3 text-sm font-semibold text-slate-200">
            {isListening
              ? isEn
                ? 'Listening... Speak your farm command now'
                : 'Écoute en cours... Parlez maintenant'
              : isEn
              ? 'Tap microphone to speak or choose a command below'
              : 'Appuyez sur le micro pour parler ou choisissez ci-dessous'}
          </p>

          {/* Transcript / Input Box */}
          <div className="w-full mt-4 bg-slate-800/80 rounded-2xl p-3.5 border border-slate-700 text-left">
            <label className="text-[11px] font-bold text-slate-400 uppercase tracking-wider block mb-1">
              {isEn ? 'Your Voice Input / Request' : 'Votre Commande Vocale'}
            </label>
            <div className="flex items-center gap-2">
              <input
                id="voice-manual-text-input"
                type="text"
                value={transcript}
                onChange={(e) => setTranscript(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && processQuery(transcript)}
                placeholder={
                  isEn
                    ? 'e.g. "I spent 30,000 on seeds" or "Check my tomato leaf"'
                    : 'ex. "J’ai dépensé 30 000 en semences" ou "Docteur plante"'
                }
                className="w-full bg-transparent text-sm text-white placeholder-slate-500 focus:outline-none"
              />
              {transcript.trim() && (
                <button
                  id="voice-send-text-btn"
                  onClick={() => processQuery(transcript)}
                  disabled={isProcessing}
                  className="bg-emerald-600 hover:bg-emerald-500 text-white px-3 py-1.5 rounded-xl text-xs font-bold shrink-0 transition-colors"
                >
                  {isProcessing ? (isEn ? 'Analyzing...' : 'Analyse...') : isEn ? 'Send' : 'Envoyer'}
                </button>
              )}
            </div>
          </div>

          {errorMsg && (
            <p className="mt-2 text-xs text-amber-400 bg-amber-950/40 border border-amber-800/50 rounded-xl px-3 py-2 text-left w-full">
              {errorMsg}
            </p>
          )}
        </div>

        {/* AI Intent Result Card */}
        {result && (
          <div
            id="voice-intent-result-card"
            className="mb-4 bg-gradient-to-br from-emerald-950/70 to-slate-900 border border-emerald-700/60 rounded-2xl p-4 text-left animate-in slide-in-from-bottom-2"
          >
            <div className="flex items-center justify-between gap-2 mb-2">
              <span className="text-[10px] font-extrabold uppercase tracking-wider px-2 py-0.5 rounded-md bg-emerald-500/20 text-emerald-300 border border-emerald-500/40">
                Intent: {result.intent.replace(/_/g, ' ')}
              </span>
              <button
                onClick={() => speakText(result.responseText)}
                title="Repeat voice output"
                className="text-emerald-400 hover:text-emerald-300 text-xs flex items-center gap-1"
              >
                {isSpeaking ? <Volume2 className="w-4 h-4 animate-bounce" /> : <Volume2 className="w-4 h-4" />}
                <span className="text-[11px] font-semibold">{isEn ? 'Listen' : 'Écouter'}</span>
              </button>
            </div>

            <p className="text-sm font-medium text-slate-100 mb-3 leading-relaxed">
              "{result.responseText}"
            </p>

            <button
              id="voice-execute-action-btn"
              onClick={handleExecuteAction}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-bold text-sm py-2.5 px-4 rounded-xl flex items-center justify-center gap-2 shadow-lg shadow-emerald-500/20 transition-all hover:scale-[1.02]"
            >
              <span>
                {isEn
                  ? `Proceed to ${result.actionTab.toUpperCase()}`
                  : `Aller à l'onglet ${result.actionTab.toUpperCase()}`}
              </span>
              <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        )}

        {/* One-Tap Voice Quick Commands */}
        <div>
          <h3 className="text-xs font-bold text-slate-400 uppercase tracking-wider mb-2">
            {isEn ? '💡 Quick Voice Presets for Farmers' : '💡 Commandes Vocales Rapides'}
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {sampleCommands.map((cmd, idx) => {
              const Icon = cmd.icon;
              return (
                <button
                  key={idx}
                  id={`sample-voice-cmd-${idx}`}
                  onClick={() => {
                    setTranscript(cmd.query);
                    processQuery(cmd.query);
                  }}
                  className="flex items-center gap-2.5 p-2.5 rounded-xl bg-slate-800/80 hover:bg-slate-750 border border-slate-700/70 text-left transition-colors group"
                >
                  <div className="w-7 h-7 rounded-lg bg-slate-700 group-hover:bg-emerald-600/30 text-emerald-400 flex items-center justify-center shrink-0">
                    <Icon className="w-4 h-4" />
                  </div>
                  <span className="text-xs text-slate-300 group-hover:text-white font-medium line-clamp-2">
                    {isEn ? cmd.labelEn : cmd.labelFr}
                  </span>
                </button>
              );
            })}
          </div>
        </div>
      </div>
    </div>
  );
};
