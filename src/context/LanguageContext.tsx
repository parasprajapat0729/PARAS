import React, { createContext, useContext, useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { TRANSLATIONS } from '../i18n/translations';
import { Language } from '../types';

interface LanguageContextValue {
  lang: Language;
  setLanguage: (newLang: Language) => void;
  t: (key: string) => string;
  localizePath: (subPath: string) => string;
  pick: <T>(en: T, hi: T) => T;
}

const LanguageContext = createContext<LanguageContextValue | null>(null);

export const LanguageProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const location = useLocation();
  const navigate = useNavigate();

  const detectFromPath = (pathname: string): Language | null => {
    if (pathname === '/hi' || pathname.startsWith('/hi/')) return 'hi';
    if (pathname === '/en' || pathname.startsWith('/en/')) return 'en';
    return null;
  };

  const [lang, setLang] = useState<Language>(() => detectFromPath(location.pathname) || 'en');

  useEffect(() => {
    const pathLang = detectFromPath(location.pathname);
    if (pathLang && pathLang !== lang) {
      setLang(pathLang);
    }
  }, [location.pathname, lang]);

  useEffect(() => {
    document.documentElement.lang = lang === 'hi' ? 'hi-IN' : 'en-IN';
  }, [lang]);

  const setLanguage = (newLang: Language) => {
    setLang(newLang);
    const { pathname, search, hash } = location;
    if (pathname === '/en' || pathname.startsWith('/en/')) {
      navigate(pathname.replace(/^\/en/, `/${newLang}`) + search + hash);
    } else if (pathname === '/hi' || pathname.startsWith('/hi/')) {
      navigate(pathname.replace(/^\/hi/, `/${newLang}`) + search + hash);
    }
  };

  const t = (key: string): string => {
    return TRANSLATIONS[lang][key] ?? TRANSLATIONS.en[key] ?? key;
  };

  const localizePath = (subPath: string): string => {
    const clean = subPath.startsWith('/') ? subPath : `/${subPath}`;
    if (clean === '/') return `/${lang}`;
    return `/${lang}${clean}`;
  };

  const pick = <T,>(en: T, hi: T): T => (lang === 'hi' ? hi : en);

  return (
    <LanguageContext.Provider value={{ lang, setLanguage, t, localizePath, pick }}>
      {children}
    </LanguageContext.Provider>
  );
};

export function useLanguage() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error('useLanguage must be used within LanguageProvider');
  return ctx;
}
