import { useCallback, useMemo } from 'react';
import { DEFAULT_LANGUAGE, resolvePath, resources } from '@/i18n/resources';
import { useLanguage } from '@/i18n/useLanguage';

type Values = Record<string, string | number>;

function interpolate(text: string, values?: Values) {
  if (!values) return text;
  return text.replace(/\{\{(\w+)\}\}/g, (match, key) => String(values[key] ?? match));
}

/**
 * Reads one translation namespace — i.e. one JSON file under `src/locales/<lang>/`.
 *
 *   const { t, list } = useTranslate('home');
 *   t('hero.title')                     -> string
 *   t('hero.greeting', { name: 'هناء' }) -> interpolated string
 *   list<Topic>('topics.items')         -> typed array
 */
export function useTranslate(namespace: string) {
  const { lang, dir } = useLanguage();

  const bundle = useMemo(
    () => resources[lang]?.[namespace] ?? resources[DEFAULT_LANGUAGE]?.[namespace],
    [lang, namespace],
  );

  const fallbackBundle = useMemo(() => resources[DEFAULT_LANGUAGE]?.[namespace], [namespace]);

  /** Raw value at a key — object, array or primitive. */
  const raw = useCallback(
    (key: string) => resolvePath(bundle, key) ?? resolvePath(fallbackBundle, key),
    [bundle, fallbackBundle],
  );

  const t = useCallback(
    (key: string, values?: Values) => {
      const value = raw(key);
      if (typeof value === 'string') return interpolate(value, values);
      if (typeof value === 'number') return String(value);
      if (import.meta.env.DEV && value === undefined) {
        console.warn(`[i18n] missing key "${key}" in ${lang}/${namespace}.json`);
      }
      return key;
    },
    [raw, lang, namespace],
  );

  /** Arrays and object groups straight out of the JSON, typed by the caller. */
  const list = useCallback(
    <T>(key: string): T[] => {
      const value = raw(key);
      return Array.isArray(value) ? (value as T[]) : [];
    },
    [raw],
  );

  const object = useCallback(
    <T>(key: string): T | undefined => {
      const value = raw(key);
      return value && typeof value === 'object' ? (value as T) : undefined;
    },
    [raw],
  );

  return { t, list, object, lang, dir };
}
