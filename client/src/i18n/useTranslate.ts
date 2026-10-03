import { useCallback, useMemo } from 'react';
import { collectList, type Bundle } from '@/i18n/flat';
import { DEFAULT_LANGUAGE, resources } from '@/i18n/resources';
import { useLanguage } from '@/i18n/useLanguage';

type Values = Record<string, string | number>;

function interpolate(text: string, values?: Values) {
  if (!values) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (match, key) => String(values[key] ?? match));
}

/**
 * Reads one translation file — `src/locales/<lang>/<namespace>.json`.
 * With no argument it reads `common.json` (nav, actions, labels, disclaimers…).
 * Keys are flat UPPER_SNAKE_CASE.
 *
 *   const { t, list } = useTranslate('home');   // home.json
 *   const { t: tc } = useTranslate();           // common.json
 *   t('HERO_TITLE')                             -> string
 *   t('HERO_GREETING', { name: 'هناء' })        -> interpolated string
 *   list<string>('SOURCES')                     -> SOURCES_1, SOURCES_2, …
 *   list<Stage>('STAGES')                       -> STAGES_1_NAME, STAGES_1_SIGNS_1, … as objects
 */
export function useTranslate(namespace = 'common') {
  const { lang, dir } = useLanguage();

  // Missing keys in the active language fall back to the default language.
  const bundle = useMemo<Bundle>(
    () => ({ ...resources[DEFAULT_LANGUAGE]?.[namespace], ...resources[lang]?.[namespace] }),
    [lang, namespace],
  );

  const t = useCallback(
    (key: string, values?: Values) => {
      const value = bundle[key];
      if (typeof value === 'string') return interpolate(value, values);
      if (value !== undefined) return String(value);
      if (import.meta.env.DEV)
        console.warn(`[i18n] missing key "${key}" in ${lang}/${namespace}.json`);
      return key;
    },
    [bundle, lang, namespace],
  );

  /** A numbered group of keys (`PREFIX_1`, `PREFIX_1_FIELD`, …) as a typed array. */
  const list = useCallback(
    <T = string>(prefix: string) => collectList(bundle, prefix) as T[],
    [bundle],
  );

  return { t, list, lang, dir };
}
