import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { LANGS, translate } from "./dictionary";

export const LANG_KEY = "vdcraft-lang";
const LanguageContext = createContext(null);

/**
 * Langue de l'interface, mémorisée dans le navigateur.
 * Le premier rendu est toujours en français (identique au serveur), puis la
 * préférence enregistrée est appliquée après le montage : pas d'écart d'hydratation.
 */
export function LanguageProvider({ children }) {
  const [lang, setLangState] = useState("fr");

  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(LANG_KEY);
      if (stored === "fr" || stored === "en") setLangState(stored);
    } catch {
      /* stockage indisponible : français par défaut */
    }
  }, []);

  useEffect(() => {
    document.documentElement.lang = lang;
  }, [lang]);

  const value = useMemo(
    () => ({
      lang,
      langs: LANGS,
      setLang: (next) => {
        if (next !== "fr" && next !== "en") return;
        setLangState(next);
        try {
          window.localStorage.setItem(LANG_KEY, next);
        } catch {
          /* stockage indisponible : le choix vaut pour la session */
        }
      },
      t: (key, vars) => translate(lang, key, vars),
      /** Texte localisé d'un objet { fr, en } du contenu éditorial. */
      tx: (pair) => (pair ? pair[lang] ?? pair.fr : ""),
    }),
    [lang],
  );

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLang() {
  const ctx = useContext(LanguageContext);
  if (!ctx) throw new Error("useLang must be used within <LanguageProvider>");
  return ctx;
}

export function useT() {
  return useLang().t;
}