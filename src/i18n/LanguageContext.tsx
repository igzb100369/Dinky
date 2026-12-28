import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import {
  DEFAULT_LOCALE,
  formatTemplate,
  LOCALE_STORAGE_KEY,
  type Locale,
  type TranslationKey,
  translations,
} from './translations';
import {
  getActiveRegionLocale,
  getActiveRegionPreference,
  REGION_LOCALE_STORAGE_KEY,
  type RegionPreference,
  resolveRegionLocale,
  setActiveRegionPreference,
  subscribeRegionLocale,
} from '../utils/formatoRegional';

function readStoredLocale(): Locale {
  if (typeof window === 'undefined') return DEFAULT_LOCALE;
  try {
    const raw = window.localStorage.getItem(LOCALE_STORAGE_KEY);
    if (raw === 'en' || raw === 'es') {
      return raw;
    }
  } catch {
    // Ignore storage errors and fall back to Spanish.
  }
  return DEFAULT_LOCALE;
}

let activeLocaleRuntime: Locale = readStoredLocale();

function applyDocumentLang(locale: Locale): void {
  activeLocaleRuntime = locale;
  if (typeof document !== 'undefined') {
    document.documentElement.lang = locale;
  }
}

// Initialize document lang immediately on module load
applyDocumentLang(activeLocaleRuntime);

export function getCurrentLocale(): Locale {
  return activeLocaleRuntime;
}

export function translateNow(
  key: TranslationKey,
  vars?: Record<string, string | number>,
  localeOverride?: Locale,
): string {
  const loc = localeOverride ?? activeLocaleRuntime;
  const dict = translations[loc] ?? translations[DEFAULT_LOCALE];
  const raw = dict[key] ?? translations[DEFAULT_LOCALE][key] ?? key;
  return formatTemplate(raw, vars);
}

export interface LanguageContextValue {
  lang: Locale;
  setLang: (next: Locale) => void;
  toggleLang: () => void;
  t: (key: TranslationKey, vars?: Record<string, string | number>) => string;
  regionPref: RegionPreference;
  regionLocale: string;
  setRegionPref: (next: RegionPreference) => void;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({
  children,
}) => {
  const [lang, setLangState] = useState<Locale>(() => readStoredLocale());
  const [regionPref, setRegionPrefState] = useState<RegionPreference>(() =>
    getActiveRegionPreference(),
  );
  const [regionLocale, setRegionLocaleState] = useState<string>(() =>
    getActiveRegionLocale(),
  );

  const setLang = useCallback((next: Locale) => {
    setLangState(next);
    applyDocumentLang(next);
    try {
      window.localStorage.setItem(LOCALE_STORAGE_KEY, next);
    } catch {
      // Ignore storage write failures.
    }
  }, []);

  const setRegionPref = useCallback((next: RegionPreference) => {
    const resolved = setActiveRegionPreference(next);
    setRegionPrefState(next);
    setRegionLocaleState(resolved);
  }, []);

  const toggleLang = useCallback(() => {
    setLang(lang === 'es' ? 'en' : 'es');
  }, [lang, setLang]);

  useEffect(() => {
    applyDocumentLang(lang);
  }, [lang]);

  useEffect(() => {
    return subscribeRegionLocale((nextLocale, nextPref) => {
      setRegionPrefState(nextPref);
      setRegionLocaleState(nextLocale);
    });
  }, []);

  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === LOCALE_STORAGE_KEY && (e.newValue === 'es' || e.newValue === 'en')) {
        setLangState(e.newValue);
        applyDocumentLang(e.newValue);
      }
      if (e.key === REGION_LOCALE_STORAGE_KEY) {
        const nextPref = (e.newValue || 'auto') as RegionPreference;
        setActiveRegionPreference(nextPref);
        setRegionPrefState(getActiveRegionPreference());
        setRegionLocaleState(resolveRegionLocale(nextPref));
      }
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, []);

  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) =>
      translateNow(key, vars, lang),
    [lang],
  );

  const value = useMemo<LanguageContextValue>(
    () => ({
      lang,
      setLang,
      toggleLang,
      t,
      regionPref,
      regionLocale,
      setRegionPref,
    }),
    [lang, setLang, toggleLang, t, regionPref, regionLocale, setRegionPref],
  );

  return (
    <LanguageContext.Provider value={value}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useTranslation(): LanguageContextValue {
  const ctx = useContext(LanguageContext);
  if (!ctx) {
    return {
      lang: activeLocaleRuntime,
      setLang: (next: Locale) => applyDocumentLang(next),
      toggleLang: () =>
        applyDocumentLang(activeLocaleRuntime === 'es' ? 'en' : 'es'),
      t: (key: TranslationKey, vars?: Record<string, string | number>) =>
        translateNow(key, vars, activeLocaleRuntime),
      regionPref: getActiveRegionPreference(),
      regionLocale: getActiveRegionLocale(),
      setRegionPref: (next: RegionPreference) => {
        setActiveRegionPreference(next);
      },
    };
  }
  return ctx;
}
