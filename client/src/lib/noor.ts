/**
 * Noor — the site assistant's identity.
 *
 * Noor is the named face of the assistant in `components/assistant/`. She is an
 * AI tool, not the digital nurse of the welcome video and not a human: the copy
 * in the `assistant` locale files says so, and that disclosure must survive any
 * visual redesign.
 *
 * Her wording lives in the locale files; only her visual configuration is here.
 */

/** The visual states Noor can present. Each one may carry its own artwork. */
export type NoorState = 'idle' | 'welcome' | 'thinking' | 'explaining' | 'success' | 'attention';

/**
 * Where Noor's character art lives. Drop the files in `client/public/media/noor/`
 * and they appear automatically; until then every state falls back to an icon
 * avatar, so the UI never depends on the artwork existing.
 */
export const NOOR_IMAGES: Record<NoorState, string> = {
  idle: '/media/noor/noor-avatar.png',
  welcome: '/media/noor/noor-welcome.png',
  thinking: '/media/noor/noor-thinking.png',
  explaining: '/media/noor/noor-explaining.png',
  success: '/media/noor/noor-success.png',
  attention: '/media/noor/noor-attention.png',
};

/** Remembers that the visitor dismissed the launcher hint. Browser-only, never sent anywhere. */
export const NOOR_HINT_STORAGE_KEY = 'bt.noor.hint-dismissed';

/**
 * Opens Noor's panel from anywhere on the page (the home hero, for one) without
 * threading state through the tree: `AssistantLauncher` owns the panel and
 * listens for this event. `voice` starts the microphone as the panel opens.
 */
export const NOOR_OPEN_EVENT = 'noor:open';

export function openNoor(voice = false) {
  window.dispatchEvent(new CustomEvent(NOOR_OPEN_EVENT, { detail: { voice } }));
}
