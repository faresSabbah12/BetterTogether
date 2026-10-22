import { createContext, useCallback, useEffect, useMemo, useState } from 'react';
import { Direction } from 'radix-ui';
import { DEFAULT_LANGUAGE, DIRECTION, ENABLED_LANGUAGES, type Language } from '@/i18n/resources';

const STORAGE_KEY = 'bt.lang';

type LanguageContextValue = {
  lang: Language;
  dir: 'rtl' | 'ltr';
  setLang: (lang: Language) => void;
  available: Language[];
};

// eslint-disable-next-line react-refresh/only-export-components
export const LanguageContext = createContext<LanguageContextValue | null>(null);

function readStoredLanguage(): Language {
  try {
    const stored = localStorage.getItem(STORAGE_KEY) as Language | null;
    if (stored && ENABLED_LANGUAGES.includes(stored)) return stored;
  } catch {
    /* storage blocked (private mode) — fall back to the default */
  }
  return DEFAULT_LANGUAGE;
}

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const [lang, setLangState] = useState<Language>(readStoredLanguage);

  useEffect(() => {
    document.documentElement.lang = lang;
    document.documentElement.dir = DIRECTION[lang];
  }, [lang]);

  const setLang = useCallback((next: Language) => {
    setLangState(next);
    try {
      localStorage.setItem(STORAGE_KEY, next);
    } catch {
      /* ignore */
    }
  }, []);

  const value = useMemo(
    () => ({ lang, dir: DIRECTION[lang], setLang, available: ENABLED_LANGUAGES }),
    [lang, setLang],
  );

  // Radix menus, radio groups and accordions read direction from here, so arrow
  // keys and alignment follow the page in both languages.
  return (
    <LanguageContext.Provider value={value}>
      <Direction.Provider dir={value.dir}>{children}</Direction.Provider>
    </LanguageContext.Provider>
  );
}
