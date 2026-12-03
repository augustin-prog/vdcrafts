import { useEffect, useState } from "react";
import { RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import LanguageSwitcher from "@/components/site/LanguageSwitcher";
import { useLang } from "@/lib/i18n/LanguageContext";
import {
  DEFAULT_LANGUAGE_PREFS,
  LANGUAGE_CHOICES,
  readLanguagePrefs,
  resetLanguagePrefs,
  writeLanguagePrefs,
} from "@/lib/i18n/preferences";

function ChoiceRow({ label, hint, value, onChange, L }) {
  return (
    <div className="flex flex-wrap items-center justify-between gap-2 py-2.5">
      <div className="min-w-0">
        <p className="text-[12px] font-semibold text-foreground">{label}</p>
        <p className="text-[10.5px] leading-relaxed text-muted-foreground">{hint}</p>
      </div>
      <select
        value={value}
        onChange={(event) => onChange(event.target.value)}
        aria-label={label}
        className="h-8 rounded-md border border-border bg-background px-2 text-[11.5px] font-medium"
      >
        {LANGUAGE_CHOICES.map((choice) => (
          <option key={choice.value} value={choice.value}>
            {L(choice.labelFr, choice.labelEn)}
          </option>
        ))}
      </select>
    </div>
  );
}

/** Paramètres → Langues : interface, noms géographiques, libellés automatiques. */
export default function LanguagePreferences() {
  const { lang } = useLang();
  const L = (fr, en) => (lang === "en" ? en : fr);
  const [prefs, setPrefs] = useState(DEFAULT_LANGUAGE_PREFS);

  useEffect(() => setPrefs(readLanguagePrefs()), []);

  const save = () => {
    setPrefs(writeLanguagePrefs(prefs));
    toast.success(L("Langues enregistrées", "Languages saved"));
  };

  const reset = () => {
    setPrefs(resetLanguagePrefs());
    toast.success(L("Langues réinitialisées", "Languages reset"));
  };

  return (
    <div className="space-y-4">
      <section className="rounded-xl border border-border bg-card p-4 shadow-card">
        <h2 className="text-[13px] font-bold text-foreground">{L("Langue de l'interface", "Interface language")}</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          {L(
            "Menus, boutons, aide et messages. Vos créations personnelles ne sont jamais traduites automatiquement.",
            "Menus, buttons, help and messages. Your own creations are never translated automatically.",
          )}
        </p>
        <div className="mt-3">
          <LanguageSwitcher />
        </div>
      </section>

      <section className="rounded-xl border border-border bg-card p-4 shadow-card">
        <h2 className="text-[13px] font-bold text-foreground">{L("Contenus générés", "Generated content")}</h2>
        <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
          {L(
            "Chaque réglage suit l'interface par défaut et peut être changé séparément.",
            "Each setting follows the interface by default and can be changed separately.",
          )}
        </p>
        <div className="mt-1 divide-y divide-border">
          <ChoiceRow
            L={L}
            label={L("Noms géographiques", "Geographic names")}
            hint={L(
              "Pays et territoires des fonds de carte. Les appellations historiques et vos textes ne changent pas.",
              "Countries and territories on map backgrounds. Historical names and your own texts stay untouched.",
            )}
            value={prefs.geo}
            onChange={(v) => setPrefs((current) => ({ ...current, geo: v }))}
          />
          <ChoiceRow
            L={L}
            label={L("Libellés automatiques", "Automatic labels")}
            hint={L(
              "Noms proposés par défaut pour les graphiques, tableaux et simulations.",
              "Default names suggested for charts, tables and simulations.",
            )}
            value={prefs.labels}
            onChange={(v) => setPrefs((current) => ({ ...current, labels: v }))}
          />
        </div>
        <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
          {L(
            "Une carte peut aussi imposer sa propre langue dans ses propriétés (Langue des noms).",
            "A map can also set its own language in its properties (Name language).",
          )}
        </p>
      </section>

      <div className="flex flex-wrap items-center gap-2">
        <button
          type="button"
          onClick={save}
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-primary px-3.5 text-[11.5px] font-semibold text-primary-foreground"
        >
          <Save className="h-3.5 w-3.5" /> {L("Enregistrer", "Save")}
        </button>
        <button
          type="button"
          onClick={reset}
          className="inline-flex h-9 items-center gap-1.5 rounded-md border border-border px-3.5 text-[11.5px] font-semibold text-foreground hover:bg-muted"
        >
          <RotateCcw className="h-3.5 w-3.5" /> {L("Réinitialiser", "Reset")}
        </button>
      </div>
    </div>
  );
}