/**
 * Voice for Noor. Listening uses the browser's own recognition — no library, nothing
 * sent to or stored by this site (Chrome and Safari do send the audio to their own
 * vendor's recognition service). Recognition is Chrome/Edge/Safari only, so the UI asks
 * `voiceInputSupported()` first and simply hides the microphone elsewhere rather
 * than offering a button that cannot work.
 *
 * Speaking asks the server (`/api/noor/speech`) for Noor's answer as audio, so she
 * has the same voice on every device. That sends her answer text to Google to be
 * spoken; nothing is stored. If the server cannot (no key, offline, signed out, or
 * the browser blocks playback), the device's own voice reads it instead.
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

/**
 * The installed voice closest to `locale`, preferring an exact tag (`ar-JO`)
 * over the same language (`ar-EG`). Undefined means "let the browser choose" —
 * every platform ships a different set, and a missing Arabic voice must not
 * stop Noor speaking.
 */
function voiceFor(locale: string) {
  const voices = window.speechSynthesis.getVoices();
  const language = locale.split('-')[0];
  return (
    voices.find((voice) => voice.lang.replace('_', '-') === locale) ??
    voices.find((voice) => voice.lang.startsWith(language))
  );
}

/**
 * Reads Noor's answer aloud, replacing anything already being spoken: the server's
 * voice when it answers, the device's own voice when it does not.
 *
 * `onStart`/`onEnd` drive her mouth and the voice button's label, so they must
 * both fire or neither: nothing to say calls `onEnd` immediately rather than
 * leaving the interface waiting on a voice that will never arrive.
 */
export async function speak(
  text: string,
  lang: string,
  token: string | null,
  onStart?: () => void,
  onEnd?: () => void,
) {
  if (!text) {
    onEnd?.();
    return;
  }
  stopSpeaking(); // also invalidates any earlier request still downloading
  const mine = turn;

  const blob = token ? await fetchVoice(text, token) : null;
  if (mine !== turn) return; // silenced, or replaced, while it downloaded
  if (blob && (await playVoice(blob, onStart, onEnd))) return;
  if (mine !== turn) return; // `pause()` made the pending `play()` reject
  speakWithDevice(text, lang, onStart, onEnd);
}

/** Bumped by every `speak`/`stopSpeaking`, so a slow download never talks over a newer or silenced one. */
let turn = 0;
let stopAudio: (() => void) | null = null;

/** Noor's answer as MP3 from the server, or null for "use the device's voice". */
async function fetchVoice(text: string, token: string): Promise<Blob | null> {
  try {
    const response = await fetch('/api/noor/speech', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${token}` },
      body: JSON.stringify({ text }),
    });
    return response.ok ? await response.blob() : null;
  } catch {
    return null;
  }
}

/** False when the browser refuses to play (e.g. iOS Safari after an async gap): the caller falls back. */
async function playVoice(blob: Blob, onStart?: () => void, onEnd?: () => void) {
  const url = URL.createObjectURL(blob);
  const element = new Audio(url);
  const release = () => {
    element.onplaying = element.onended = element.onerror = null;
    URL.revokeObjectURL(url);
    stopAudio = null;
  };
  element.onplaying = () => onStart?.();
  element.onended = element.onerror = () => {
    release();
    onEnd?.();
  };
  stopAudio = () => {
    element.pause();
    release();
  };
  try {
    await element.play();
    return true;
  } catch {
    release();
    return false;
  }
}

function speakWithDevice(text: string, lang: string, onStart?: () => void, onEnd?: () => void) {
  if (!voiceOutputSupported()) {
    onEnd?.();
    return;
  }
  silenceCurrent();
  window.speechSynthesis.cancel();

  const locale = localeOf(lang);
  const utterance = new SpeechSynthesisUtterance(text);
  utterance.lang = locale;
  utterance.rate = 0.95;
  // Chrome loads voices asynchronously; an empty list here just means default.
  const match = voiceFor(locale);
  if (match) utterance.voice = match;

  utterance.onstart = () => onStart?.();
  utterance.onend = () => onEnd?.();
  utterance.onerror = () => onEnd?.();
  current = utterance;
  window.speechSynthesis.speak(utterance);
}

/**
 * The utterance being spoken, kept only so its callbacks can be detached before
 * it is cancelled. Without this, cancelling fires the old utterance's `onend`
 * — sometimes after the replacement has already started — and the interface
 * decides Noor stopped talking while she is mid-sentence.
 */
let current: SpeechSynthesisUtterance | null = null;

function silenceCurrent() {
  if (current) current.onstart = current.onend = current.onerror = null;
  current = null;
}

export function stopSpeaking() {
  turn++;
  stopAudio?.();
  if (!voiceOutputSupported()) return;
  silenceCurrent();
  window.speechSynthesis.cancel();
}
