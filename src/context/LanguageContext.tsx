import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';

export type AppLang = 'EN' | 'HI' | 'TE';

const STORAGE_KEY = 'jalraksh_lang';

function readInitialLang(): AppLang {
  try {
    const saved = window.localStorage.getItem(STORAGE_KEY);
    if (saved === 'EN' || saved === 'HI' || saved === 'TE') return saved;
  } catch {}
  return 'EN';
}

interface LanguageContextValue {
  lang: AppLang;
  setLang: (next: AppLang) => void;
}

const LanguageContext = createContext<LanguageContextValue>({
  lang: 'EN',
  setLang: () => {},
});

export function LanguageProvider({ children }: { children: ReactNode }) {
  const [lang, setLangState] = useState<AppLang>(readInitialLang);

  const setLang = (next: AppLang) => {
    setLangState(next);
    try {
      window.localStorage.setItem(STORAGE_KEY, next);
    } catch {}
  };

  useEffect(() => {
    document.documentElement.lang = lang === 'HI' ? 'hi' : lang === 'TE' ? 'te' : 'en';
  }, [lang]);

  return <LanguageContext.Provider value={{ lang, setLang }}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  return useContext(LanguageContext);
}
