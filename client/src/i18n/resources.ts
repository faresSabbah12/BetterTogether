/**
 * All translation files are loaded from `src/locales/<lang>/<namespace>.json`.
 * Drop a new JSON file in and it is available immediately as
 * `useTranslate('<namespace>')` — no registration step.
 */
export const LANGUAGES = ['ar', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'ar';

/** Languages the UI is actually complete in. Add 'en' once every namespace is translated. */
export const ENABLED_LANGUAGES: Language[] = ['ar'];

export const DIRECTION: Record<Language, 'rtl' | 'ltr'> = { ar: 'rtl', en: 'ltr' };

export const LANGUAGE_LABEL: Record<Language, string> = { ar: 'العربية', en: 'English' };

type Dict = Record<string, unknown>;

const files = import.meta.glob<{ default: Dict }>('../locales/*/*.json', { eager: true });

/** { ar: { home: {...}, common: {...} }, en: { ... } } */
export const resources = Object.entries(files).reduce<Record<string, Record<string, Dict>>>(
  (acc, [path, mod]) => {
    const match = path.match(/locales\/([^/]+)\/([^/]+)\.json$/);
    if (!match) return acc;
    const [, lang, namespace] = match;
    (acc[lang] ??= {})[namespace] = mod.default;
    return acc;
  },
  {},
);

/** Resolve a dot path ("hero.title", "topics.items.0.label") inside a namespace object. */
export function resolvePath(source: unknown, path: string): unknown {
  return path
    .split('.')
    .reduce<unknown>(
      (value, key) => (value == null ? undefined : (value as Record<string, unknown>)[key]),
      source,
    );
}
