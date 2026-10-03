import type { Bundle } from '@/i18n/flat';

/**
 * All translation files are loaded from `src/locales/<lang>/<namespace>.json`.
 * Drop a new JSON file in and it is available immediately as
 * `useTranslate('<namespace>')` — no registration step. Keys are flat UPPER_SNAKE_CASE
 * (see flat.ts); `useTranslate()` with no argument reads `common.json`.
 */
export const LANGUAGES = ['ar', 'en'] as const;
export type Language = (typeof LANGUAGES)[number];

export const DEFAULT_LANGUAGE: Language = 'ar';

/** Languages the UI is actually complete in. Add 'en' once every namespace is translated. */
export const ENABLED_LANGUAGES: Language[] = ['ar'];

export const DIRECTION: Record<Language, 'rtl' | 'ltr'> = { ar: 'rtl', en: 'ltr' };

export const LANGUAGE_LABEL: Record<Language, string> = { ar: 'العربية', en: 'English' };

const files = import.meta.glob<{ default: Bundle }>('../locales/*/*.json', { eager: true });

/** { ar: { home: {...}, common: {...} }, en: { ... } } */
export const resources = Object.entries(files).reduce<Record<string, Record<string, Bundle>>>(
  (acc, [path, mod]) => {
    const match = path.match(/locales\/([^/]+)\/([^/]+)\.json$/);
    if (!match) return acc;
    const [, lang, namespace] = match;
    (acc[lang] ??= {})[namespace] = mod.default;
    return acc;
  },
  {},
);
