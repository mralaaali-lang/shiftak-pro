import React from "react";
import { createContext, useContext, useState, useCallback, useEffect } from "react";
import ar, { type Translations } from "../i18n/ar";
import en from "../i18n/en";

type Locale = "ar" | "en";
type Currency = "EGP" | "SAR" | "USD" | "AED";

const LOCALE_KEY = "dh_locale";
const DARK_KEY = "dh_darkMode";
const CURRENCY_KEY = "dh_currency";
const NUMERALS_KEY = "dh_numerals";

const translations: Record<Locale, Translations> = { ar, en };
const dirs: Record<Locale, "rtl" | "ltr"> = { ar: "rtl", en: "ltr" };

const CURRENCY_SYMBOLS: Record<Currency, string> = {
  EGP: "ج.م",
  SAR: "ر.س",
  USD: "$",
  AED: "د.إ",
};

const CURRENCY_LOCALES: Record<Currency, string> = {
  EGP: "ar-EG",
  SAR: "ar-SA",
  USD: "en-US",
  AED: "ar-AE",
};

interface UIContextValue {
  locale: Locale;
  dir: "rtl" | "ltr";
  darkMode: boolean;
  currency: Currency;
  useArabicNumerals: boolean;
  t: (key: string, vars?: Record<string, string | number>) => string;
  setLocale: (l: Locale) => void;
  toggleLang: () => void;
  toggleDark: () => void;
  setCurrency: (c: Currency) => void;
  toggleNumerals: () => void;
  formatCurrency: (amount: number) => string;
  formatNumber: (n: number) => string;
}

const UIContext = createContext<UIContextValue>({
  locale: "ar",
  dir: "rtl",
  darkMode: false,
  currency: "EGP",
  useArabicNumerals: true,
  t: () => "",
  setLocale: () => {},
  toggleLang: () => {},
  toggleDark: () => {},
  setCurrency: () => {},
  toggleNumerals: () => {},
  formatCurrency: () => "",
  formatNumber: () => "",
});

function resolve(obj: unknown, path: string): unknown {
  return path.split(".").reduce((acc, part) => {
    if (acc && typeof acc === "object" && part in acc)
      return (acc as Record<string, unknown>)[part];
    return undefined;
  }, obj);
}

const ls = {
  get(key: string): string | null {
    try { return localStorage.getItem(key); } catch { return null; }
  },
  set(key: string, value: string) {
    try { localStorage.setItem(key, value); } catch { /* ignore */ }
  },
};

export const UIProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [locale, setLocaleState] = useState<Locale>(() =>
    (ls.get(LOCALE_KEY) as Locale) || "ar"
  );
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    const saved = ls.get(DARK_KEY);
    if (saved !== null) return saved === "true";
    try { return document.documentElement.classList.contains("dark"); } catch { return false; }
  });
  
  const [currency, setCurrencyState] = useState<Currency>(() =>
    (ls.get(CURRENCY_KEY) as Currency) || "EGP"
  );
  const [useArabicNumerals, setArabicNumerals] = useState<boolean>(() => {
    const saved = ls.get(NUMERALS_KEY);
    return saved !== null ? saved === "true" : false;
  });

  const setLocale = useCallback((l: Locale) => {
    ls.set(LOCALE_KEY, l);
    setLocaleState(l);
  }, []);

  const setCurrency = useCallback((c: Currency) => {
    ls.set(CURRENCY_KEY, c);
    setCurrencyState(c);
  }, []);

  const toggleLang = useCallback(() => {
    setLocale(locale === "ar" ? "en" : "ar");
  }, [locale, setLocale]);

  const toggleDark = useCallback(() => {
    setDarkMode((prev) => !prev);
  }, []);

  const toggleNumerals = useCallback(() => {
    setArabicNumerals((prev) => {
      const next = !prev;
      ls.set(NUMERALS_KEY, String(next));
      return next;
    });
  }, []);

  const formatCurrency = useCallback(
    (amount: number): string => {
      const symbol = CURRENCY_SYMBOLS[currency];
      const safeAmount = typeof amount === "number" && !isNaN(amount) ? amount : 0;
      const numLocale = (locale === "ar" && useArabicNumerals) ? "ar-EG" : "en-US";
      return `${safeAmount.toLocaleString(numLocale)} ${symbol}`;
    },
    [currency, locale, useArabicNumerals]
  );

  const formatNumber = useCallback(
    (n: number): string => {
      if (typeof n !== "number" || isNaN(n)) return "0";
      if (locale === "ar" && useArabicNumerals) {
        return n.toLocaleString("ar-EG");
      }
      return n.toLocaleString("en-US");
    },
    [locale, useArabicNumerals]
  );

  const t = useCallback(
    (key: string, vars?: Record<string, string | number>): string => {
      const dict = translations[locale];
      let val = resolve(dict, key);
      if (typeof val !== "string") {
        val = resolve(translations.ar, key) ?? key;
      }
      let result = String(val);
      if (vars) {
        for (const [k, v] of Object.entries(vars))
          result = result.replace(`{${k}}`, String(v));
      }
      return result;
    },
    [locale]
  );

  useEffect(() => {
    document.documentElement.dir = dirs[locale];
    document.documentElement.lang = locale;
  }, [locale]);

  useEffect(() => {
    ls.set(DARK_KEY, String(darkMode));
    document.documentElement.classList.toggle("dark", darkMode);
  }, [darkMode]);

  return (
    <UIContext.Provider value={{ 
      locale, 
      dir: dirs[locale], 
      darkMode, 
      currency,
      useArabicNumerals,
      t, 
      setLocale, 
      toggleLang, 
      toggleDark, 
      setCurrency,
      toggleNumerals,
      formatCurrency,
      formatNumber,
    }}>
      {children}
    </UIContext.Provider>
  );
};

export const useUI = () => useContext(UIContext);