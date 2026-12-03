import { useEffect, useState } from "react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { LANGUAGE_PREFS_KEY, readLanguagePrefs, resolveLang } from "./preferences";

/**
 * Langue des noms géographiques : réglage dédié, sinon langue de l'interface.
 * Lue après le montage pour ne pas provoquer d'écart entre serveur et navigateur.
 */
export function useGeoLanguage() {
  const { lang } = useLang();
  const [choice, setChoice] = useState("auto");

  useEffect(() => {
    setChoice(readLanguagePrefs().geo);
    const onChange = () => setChoice(readLanguagePrefs().geo);
    window.addEventListener("storage", onChange);
    window.addEventListener("vdcraft-language-prefs", onChange);
    return () => {
      window.removeEventListener("storage", onChange);
      window.removeEventListener("vdcraft-language-prefs", onChange);
    };
  }, []);

  return resolveLang(choice, lang);
}

export { LANGUAGE_PREFS_KEY };