import { createContext, useCallback, useContext, useEffect, useMemo, useState } from "react";
import { fr, en } from "@/lib/translations";

const DICTS = { fr, en };
const LANG_KEY = "notos_lang";
const I18nContext = createContext(null);

function detectLanguage() {
  try {
    const stored = localStorage.getItem(LANG_KEY);
    if (stored && DICTS[stored]) return stored;
  } catch {
    /* rien */
  }
  return "fr";
}

function lookup(dict, key) {
  if (dict && Object.prototype.hasOwnProperty.call(dict, key)) return dict[key];
  return key.split(".").reduce((acc, part) => (acc && typeof acc === "object" ? acc[part] : undefined), dict);
}

export function I18nProvider({ children }) {
  const [language, setLanguageState] = useState(detectLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
  }, [language]);

  const setLanguage = useCallback((lang, persist = true) => {
    if (!DICTS[lang]) return;
    setLanguageState(lang);
    if (persist) {
      try {
        localStorage.setItem(LANG_KEY, lang);
      } catch {
        /* rien */
      }
    }
  }, []);

  const t = useCallback(
    (key, vars) => {
      let value = lookup(DICTS[language], key);
      if (value === undefined) value = lookup(DICTS.fr, key);
      if (value === undefined) return key;
      if (typeof value !== "string") return key;
      if (!vars) return value;
      return value.replace(/\{\{(\w+)\}\}/g, (_, name) => (vars[name] !== undefined ? String(vars[name]) : `{{${name}}}`));
    },
    [language]
  );

  const value = useMemo(() => ({ language, setLanguage, t }), [language, setLanguage, t]);
  return <I18nContext.Provider value={value}>{children}</I18nContext.Provider>;
}

export function useI18n() {
  const ctx = useContext(I18nContext);
  if (!ctx) throw new Error("useI18n must be used inside I18nProvider");
  return ctx;
}
