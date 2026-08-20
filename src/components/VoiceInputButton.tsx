import React, { useState, useEffect } from 'react';
import { Mic, MicOff, Loader2 } from 'lucide-react';
import { startSpeechRecognition, stopSpeechRecognition, isSpeechRecognitionSupported } from '../utils/speechToText.js';
import { Language } from '../types/index.js';

interface VoiceInputButtonProps {
  onTranscribed: (text: string) => void;
  language?: Language;
  placeholderPrompt?: string;
  className?: string;
  size?: 'sm' | 'md' | 'lg';
}

export const VoiceInputButton: React.FC<VoiceInputButtonProps> = ({
  onTranscribed,
  language = 'en',
  placeholderPrompt,
  className = '',
  size = 'md',
}) => {
  const isEn = language === 'en';
  const [isListening, setIsListening] = useState(false);
  const [interimText, setInterimText] = useState('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  useEffect(() => {
    return () => {
      stopSpeechRecognition();
    };
  }, []);

  const handleToggleListening = (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    if (isListening) {
      stopSpeechRecognition();
      setIsListening(false);
      setInterimText('');
      setFeedbackMsg(null);
      return;
    }

    if (!isSpeechRecognitionSupported()) {
      // Prompt user or simulate fallback
      setFeedbackMsg(isEn ? 'Microphone not supported in this browser' : 'Micro non supporté sur ce navigateur');
      setTimeout(() => setFeedbackMsg(null), 3000);
      return;
    }

    setIsListening(true);
    setInterimText('');
    setFeedbackMsg(isEn ? 'Listening... Speak now' : 'Écoute en cours... Parlez');

    startSpeechRecognition({
      lang: language === 'fr' ? 'fr' : 'en',
      onStart: () => {
        setIsListening(true);
      },
      onInterimResult: (text) => {
        setInterimText(text);
      },
      onFinalResult: (text) => {
        if (text) {
          onTranscribed(text);
          setFeedbackMsg(isEn ? 'Transcribed!' : 'Transcrit !');
          setTimeout(() => setFeedbackMsg(null), 1800);
        }
        setIsListening(false);
        setInterimText('');
      },
      onError: (err) => {
        console.warn('Speech-to-text error:', err);
        setIsListening(false);
        setInterimText('');
        if (err === 'not-allowed') {
          setFeedbackMsg(isEn ? 'Mic permission denied' : 'Accès micro refusé');
        } else {
          setFeedbackMsg(isEn ? 'Could not hear clearly' : 'Voix non détectée');
        }
        setTimeout(() => setFeedbackMsg(null), 2500);
      },
      onEnd: () => {
        setIsListening(false);
      },
    });
  };

  const sizeClasses = {
    sm: 'p-1.5 text-xs',
    md: 'p-2 text-sm',
    lg: 'p-2.5 text-base',
  }[size];

  const iconSizes = {
    sm: 'w-3.5 h-3.5',
    md: 'w-4 h-4',
    lg: 'w-5 h-5',
  }[size];

  return (
    <div className="relative inline-flex items-center">
      <button
        type="button"
        id="btn-voice-input-transcribe"
        onClick={handleToggleListening}
        title={
          isListening
            ? isEn
              ? 'Click to stop recording'
              : 'Cliquer pour arrêter'
            : isEn
            ? 'Click to speak & transcribe directly'
            : 'Parler pour transcrire automatiquement'
        }
        className={`rounded-xl transition-all flex items-center justify-center gap-1 font-semibold select-none ${sizeClasses} ${
          isListening
            ? 'bg-red-600 hover:bg-red-700 text-white shadow-md shadow-red-500/30 animate-pulse'
            : 'bg-slate-100 hover:bg-emerald-100 text-slate-600 hover:text-emerald-800 border border-slate-200 hover:border-emerald-300'
        } ${className}`}
      >
        {isListening ? (
          <Mic className={`${iconSizes} animate-bounce`} />
        ) : (
          <Mic className={iconSizes} />
        )}
      </button>

      {/* Real-time Status Tooltip / Float */}
      {(isListening || feedbackMsg) && (
        <div
          className={`absolute bottom-full mb-1.5 left-1/2 -translate-x-1/2 z-50 px-2.5 py-1 rounded-lg text-[11px] font-bold whitespace-nowrap shadow-lg transition-all ${
            isListening
              ? 'bg-slate-900 text-emerald-300 border border-emerald-500/40'
              : 'bg-slate-800 text-white'
          }`}
        >
          {interimText ? (
            <span className="italic">"{interimText}"</span>
          ) : (
            feedbackMsg || (isEn ? 'Listening...' : 'Écoute...')
          )}
        </div>
      )}
    </div>
  );
};
