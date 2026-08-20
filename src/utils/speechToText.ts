/**
 * Web Speech Recognition & Microphone Voice-to-Text helper
 */

// Define SpeechRecognition interface for TypeScript
interface IWindow extends Window {
  SpeechRecognition?: any;
  webkitSpeechRecognition?: any;
}

export interface SpeechRecognitionHandlers {
  lang?: 'en' | 'fr';
  onInterimResult?: (text: string) => void;
  onFinalResult: (text: string) => void;
  onError?: (error: string) => void;
  onEnd?: () => void;
  onStart?: () => void;
}

export function isSpeechRecognitionSupported(): boolean {
  if (typeof window === 'undefined') return false;
  const win = window as unknown as IWindow;
  return Boolean(win.SpeechRecognition || win.webkitSpeechRecognition);
}

let activeRecognition: any = null;

export function startSpeechRecognition({
  lang = 'en',
  onInterimResult,
  onFinalResult,
  onError,
  onEnd,
  onStart,
}: SpeechRecognitionHandlers): () => void {
  if (typeof window === 'undefined') {
    onError?.('Speech recognition is not available in this environment');
    return () => {};
  }

  const win = window as unknown as IWindow;
  const SpeechRecognitionClass = win.SpeechRecognition || win.webkitSpeechRecognition;

  if (!SpeechRecognitionClass) {
    onError?.('Speech recognition is not supported in your browser');
    return () => {};
  }

  // Stop any active instance
  if (activeRecognition) {
    try {
      activeRecognition.abort();
    } catch {
      // ignore
    }
  }

  try {
    const recognition = new SpeechRecognitionClass();
    activeRecognition = recognition;

    recognition.continuous = false;
    recognition.interimResults = true;
    recognition.lang = lang === 'fr' ? 'fr-FR' : 'en-US';
    recognition.maxAlternatives = 1;

    let finalTranscript = '';

    recognition.onstart = () => {
      onStart?.();
    };

    recognition.onresult = (event: any) => {
      let interimTranscript = '';
      for (let i = event.resultIndex; i < event.results.length; ++i) {
        const transcript = event.results[i][0].transcript;
        if (event.results[i].isFinal) {
          finalTranscript += transcript;
        } else {
          interimTranscript += transcript;
        }
      }

      if (interimTranscript && onInterimResult) {
        onInterimResult(interimTranscript);
      }

      if (finalTranscript) {
        onFinalResult(finalTranscript.trim());
      }
    };

    recognition.onerror = (event: any) => {
      console.warn('Speech recognition error event:', event.error);
      onError?.(event.error || 'Speech recognition error');
    };

    recognition.onend = () => {
      activeRecognition = null;
      onEnd?.();
    };

    recognition.start();

    return () => {
      try {
        recognition.stop();
      } catch {
        // ignore
      }
      activeRecognition = null;
    };
  } catch (err: any) {
    console.error('Failed to initialize speech recognition', err);
    onError?.(err.message || 'Could not start microphone');
    return () => {};
  }
}

export function stopSpeechRecognition() {
  if (activeRecognition) {
    try {
      activeRecognition.stop();
    } catch {
      // ignore
    }
    activeRecognition = null;
  }
}
