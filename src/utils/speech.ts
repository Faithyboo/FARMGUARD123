/**
 * Text-to-Speech audio helper for farmers who prefer listening.
 * Uses Web Speech API (window.speechSynthesis).
 */
export function speakText(text: string, lang: 'en' | 'fr' = 'en', onEnd?: () => void) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
    return false;
  }

  // Cancel any ongoing speech
  window.speechSynthesis.cancel();

  // Strip markdown styling symbols like ** or ## or _ to make speech sound natural
  const cleanText = text
    .replace(/[*#_`~>]/g, '')
    .replace(/FCFA/gi, 'FCFA Francs')
    .replace(/kg\b/gi, 'kilograms')
    .replace(/\bha\b/gi, 'hectares')
    .trim();

  if (!cleanText) return false;

  const utterance = new SpeechSynthesisUtterance(cleanText);
  utterance.lang = lang === 'fr' ? 'fr-FR' : 'en-US';
  utterance.rate = 0.95; // Slightly slower, very clear pace
  utterance.pitch = 1.0;

  if (onEnd) {
    utterance.onend = onEnd;
    utterance.onerror = onEnd;
  }

  window.speechSynthesis.speak(utterance);
  return true;
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel();
  }
}

export function isSpeechSupported(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window;
}
