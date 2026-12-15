"use client";

import en from "@/messages/en.json";
import am from "@/messages/am.json";
import { createContext, useCallback, useContext, useEffect, useMemo, useSyncExternalStore } from "react";

type Locale = "en" | "am";
type Messages = typeof en;

const dictionaries: Record<Locale, Messages> = { en, am };
const localeEvent = "inu-id-locale-change";

function subscribeToLocale(callback: () => void) {
  window.addEventListener(localeEvent, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(localeEvent, callback);
    window.removeEventListener("storage", callback);
  };
}

function getLocaleSnapshot(): Locale {
  return window.localStorage.getItem("inu-id-locale") === "am" ? "am" : "en";
}

function getServerLocaleSnapshot(): Locale {
  return "en";
}

const LanguageContext = createContext<{
  locale: Locale;
  setLocale: (locale: Locale) => void;
  t: Messages;
} | null>(null);

export function LanguageProvider({ children }: { children: React.ReactNode }) {
  const locale = useSyncExternalStore(subscribeToLocale, getLocaleSnapshot, getServerLocaleSnapshot);

  useEffect(() => {
    document.documentElement.lang = locale === "am" ? "am" : "en";
  }, [locale]);

  const setLocale = useCallback((nextLocale: Locale) => {
    window.localStorage.setItem("inu-id-locale", nextLocale);
    window.dispatchEvent(new Event(localeEvent));
  }, []);

  const value = useMemo(
    () => ({
      locale,
      setLocale,
      t: dictionaries[locale],
    }),
    [locale, setLocale],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) throw new Error("useLanguage must be used within LanguageProvider");
  return context;
}
