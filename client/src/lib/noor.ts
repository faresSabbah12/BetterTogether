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

/**
 * What Noor is doing right now. The avatar reads this and nothing else, so a new
 * way of drawing her (a 3D model, say) only has to understand these five words.
 */
export type NoorState = 'idle' | 'listening' | 'thinking' | 'speaking' | 'attention';

/** Noor's photo (598×566, face in the upper middle): `NoorAvatar` at every size, and the home hero. */
export const NOOR_PORTRAIT_URL = '/media/noor/noor-photo.jpg';

/**
 * Where a rigged 3D Noor would be loaded from once a model exists — see
 * `client/public/media/noor/README.md` for the asset specification. Nothing
 * loads this yet: `NoorAvatar` shows the portrait above.
 */
export const NOOR_MODEL_URL = '/media/noor/noor.glb';

/** Remembers that the visitor dismissed the launcher hint. Browser-only, never sent anywhere. */
export const NOOR_HINT_STORAGE_KEY = 'bt.noor.hint-dismissed';

/**
 * Guests may ask Noor this many questions before she asks them to sign in. A
 * courtesy counted in the browser; the API's per-IP limit is the real cap.
 */
export const NOOR_GUEST_QUESTIONS = 3;
export const NOOR_GUEST_STORAGE_KEY = 'bt.noor.guest-questions';

/**
 * Opens Noor's panel from anywhere on the page (the home hero, for one) without
 * threading state through the tree: `AssistantLauncher` owns the panel and
 * listens for this event. `voice` starts the microphone as the panel opens.
 */
export const NOOR_OPEN_EVENT = 'noor:open';

export function openNoor(voice = false) {
  window.dispatchEvent(new CustomEvent(NOOR_OPEN_EVENT, { detail: { voice } }));
}
