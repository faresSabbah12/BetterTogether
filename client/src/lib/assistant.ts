import { resources } from '@/i18n/resources';
import type { ChatTurnDto } from '@/lib/api';
import type { NoorProfile } from '@/lib/profile';
import {
  buildIndex,
  checkSafety,
  search,
  type IndexEntry,
  type SafetyKind,
} from '@/lib/assistantCore';

export { checkSafety, normalize, type IndexEntry, type SafetyKind } from '@/lib/assistantCore';

export type AssistantAnswer = {
  safety?: SafetyKind;
  /** Grounded excerpts from the site, best match first. Empty means "I don't know". */
  matches: IndexEntry[];
  /** The model's reply, when `/api/noor` answered. Absent = offline search only. */
  text?: string;
};

let cached: IndexEntry[] | null = null;

function getIndex(): IndexEntry[] {
  cached ??= buildIndex(resources.ar ?? {});
  return cached;
}

/**
 * The offline answer: safety rules first, then a search over the site's own
 * approved content. No network, nothing stored. Stays as the fallback once a
 * model is connected, so the assistant still works without one.
 */
export function askLocal(question: string): AssistantAnswer {
  const safety = checkSafety(question);
  return { safety, matches: search(getIndex(), question) };
}

/**
 * What Noor answers with: the site's own excerpts, plus a model reply grounded
 * in them when `/api/noor` is available (see `client/api/noor.ts`).
 *
 * Two rules hold whatever the provider is —
 *   1. `checkSafety` runs on the raw question BEFORE anything leaves the browser;
 *      a safety hit short-circuits here and never reaches the model.
 *   2. any failure (no key, offline, bad response) falls back to `askLocal`, so
 *      the assistant still answers from the site's content.
 *
 * `token` is the Clerk session token; `/api/noor` refuses to call the model without one.
 */
export type HistoryTurn = { role: 'user' | 'assistant'; content: string };

export async function ask(
  question: string,
  token?: string | null,
  history: HistoryTurn[] = [],
  /** Gender, marital status and age from the account — never the name (see `noorProfile`). */
  profile: NoorProfile = {},
): Promise<AssistantAnswer> {
  const local = askLocal(question);
  if (local.safety) return local;

  try {
    const response = await fetch('/api/noor', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        ...(token && { Authorization: `Bearer ${token}` }),
      },
      body: JSON.stringify({ question, context: local.matches, history, profile }),
    });
    if (!response.ok) return local;

    const { text } = (await response.json()) as { text?: string };
    return text ? { ...local, text } : local;
  } catch {
    return local;
  }
}

const SAFETY_KINDS: readonly SafetyKind[] = [
  'urgent',
  'selfHarm',
  'coercion',
  'diagnosis',
  'prescription',
];

/** A turn as the server keeps it: excerpt ids only, never their text or links. */
export function toSavedTurn(question: string, answer: AssistantAnswer): ChatTurnDto {
  return {
    question,
    text: answer.text ?? null,
    safety: answer.safety ?? null,
    matchIds: answer.matches.map((match) => match.id),
  };
}

/** Back from the server. Excerpts come from this site's own index; ids it no longer has are dropped. */
export function fromSavedTurn(turn: ChatTurnDto): { question: string; answer: AssistantAnswer } {
  const index = getIndex();
  return {
    question: turn.question,
    answer: {
      safety: SAFETY_KINDS.find((kind) => kind === turn.safety),
      matches: turn.matchIds.flatMap((id) => index.find((entry) => entry.id === id) ?? []),
      ...(turn.text && { text: turn.text }),
    },
  };
}
