import { resources } from '@/i18n/resources';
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
};

let cached: IndexEntry[] | null = null;

function getIndex(): IndexEntry[] {
  cached ??= buildIndex(resources.ar ?? {});
  return cached;
}

/**
 * Demo assistant: safety rules first, then a search over the site's own approved
 * content. No AI provider is called, nothing leaves the browser, nothing is stored.
 * See Docs/FRONTEND-GUIDE.md §7 for how to put a real model behind this.
 */
export function ask(question: string): AssistantAnswer {
  const safety = checkSafety(question);
  return { safety, matches: search(getIndex(), question) };
}
