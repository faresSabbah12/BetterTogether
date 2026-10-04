/**
 * Voice for Noor, using the browser's own speech APIs — no library, no upload,
 * nothing stored. Recognition is Chrome/Edge/Safari only, so the UI asks
 * `voiceInputSupported()` first and simply hides the microphone elsewhere rather
 * than offering a button that cannot work.
 */

/** Only the slice of the (still unstandardised) recognition API we use. */
type Recognition = {
  lang: string;
  continuous: boolean;
  interimResults: boolean;
  onstart: (() => void) | null;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
};

type RecognitionWindow = {
  SpeechRecognition?: new () => Recognition;
  webkitSpeechRecognition?: new () => Recognition;
};

function recognitionClass() {
  if (typeof window === 'undefined') return undefined;
  const scope = window as unknown as RecognitionWindow;
  return scope.SpeechRecognition ?? scope.webkitSpeechRecognition;
}

export const voiceInputSupported = () => Boolean(recognitionClass());

export const voiceOutputSupported = () =>
  typeof window !== 'undefined' && 'speechSynthesis' in window;

/** BCP-47 tag per site language. Arabic uses the Levantine-friendly `ar-JO`. */
const LOCALE: Record<string, string> = { ar: 'ar-JO', en: 'en-US' };

const localeOf = (lang: string) => LOCALE[lang] ?? 'ar-JO';

type Handlers = {
  /** Fires once the microphone is actually live — not when `listen` is called. */
  onStart: () => void;
  onResult: (transcript: string) => void;
  onEnd: () => void;
};

/**
 * Listens for one utterance. `onEnd` always fires once, whether a transcript
 * arrived or not. Returns a cancel function.
 */
export function listen(lang: string, { onStart, onResult, onEnd }: Handlers): () => void {
  const Recognition = recognitionClass();
  if (!Recognition) {
    onEnd();
    return () => {};
  }

  const recognition = new Recognition();
  recognition.lang = localeOf(lang);
  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => onStart();
  recognition.onresult = (event) => {
    const transcript = event.results[0]?.[0]?.transcript?.trim();
    if (transcript) onResult(transcript);
  };
  // A denied microphone or a silent room both just end the turn — the visitor
  // can still type, so there is nothing to report.
  recognition.onerror = () => onEnd();
  recognition.onend = () => onEnd();

  try {
    recognition.start();
  } catch {
    onEnd();
  }
  return () => recognition.abort();
}

/** Reads Noor's answer aloud, replacing anything already being spoken. */
export function speak(text: string, lang: string) {
  if (!voiceOutputSupported() || !text) return;
  window.speechSynthesis.cancel();
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = localeOf(lang);
  utterance.rate = 0.95;
  window.speechSynthesis.speak(utterance);
}

export function stopSpeaking() {
  if (voiceOutputSupported()) window.speechSynthesis.cancel();
}
