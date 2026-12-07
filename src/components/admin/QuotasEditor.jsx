import { useEffect, useState } from "react";
import { Loader2, Save } from "lucide-react";
import { cn } from "@/lib/utils";

const QUOTA_FIELDS = [
  { key: "projects", fr: "Supports en ligne", en: "Online projects" },
  { key: "pages_per_project", fr: "Pages par support", en: "Pages per file" },
  { key: "objects_per_project", fr: "Objets par support", en: "Objects per file" },
  { key: "folders", fr: "Dossiers", en: "Folders" },
  { key: "layers_per_project", fr: "Calques par support", en: "Layers per file" },
  { key: "ai_generations_per_month", fr: "Réponses IA / mois", en: "AI answers / month" },
  { key: "storage_mb", fr: "Stockage indicatif (Mo)", en: "Indicative storage (MB)" },
];

const TECHNICAL_FIELDS = [
  { key: "projects", fr: "Plafond projets", en: "Projects ceiling" },
  { key: "pages_per_project", fr: "Plafond pages", en: "Pages ceiling" },
  { key: "folders", fr: "Plafond dossiers", en: "Folders ceiling" },
  { key: "layers_per_project", fr: "Plafond calques", en: "Layers ceiling" },
];

const numberInput =
  "h-7 w-16 rounded border border-border bg-background px-1.5 text-[11px] text-foreground outline-none focus:border-primary";

/** Édition des quotas : le serveur revalide et borne chaque valeur enregistrée. */
export default function QuotasEditor({ config, onSave, busy, lang = "fr" }) {
  const L = (fr, en) => (lang === "en" ? en : fr);
  const [plans, setPlans] = useState(config.plans);
  const [ai, setAi] = useState(config.ai);
  const [billing, setBilling] = useState(config.billing || { sandbox_checkout_enabled: false });

  useEffect(() => {
    setPlans(config.plans);
    setAi(config.ai);
    setBilling(config.billing || { sandbox_checkout_enabled: false });
  }, [config]);

  const setQuota = (planId, field, value) => {
    const parsed = value === "" ? -1 : Number(value);
    setPlans((prev) => ({
      ...prev,
      [planId]: { ...prev[planId], quotas: { ...prev[planId].quotas, [field]: parsed } },
    }));
  };

  const setTechnical = (planId, field, value) => {
    const parsed = value === "" ? -1 : Number(value);
    setPlans((prev) => ({
      ...prev,
      [planId]: { ...prev[planId], technical: { ...prev[planId].technical, [field]: parsed } },
    }));
  };

  return (
    <div>
      <div className="thin-scrollbar overflow-x-auto">
        <table className="w-full min-w-[520px] text-left">
          <thead>
            <tr className="text-[10px] uppercase tracking-wider text-muted-foreground">
              <th className="py-1.5 pr-2 font-bold">{L("Quota", "Quota")}</th>
              <th className="px-2 py-1.5 font-bold">{L("Invité", "Guest")}</th>
              <th className="px-2 py-1.5 font-bold">Free</th>
              <th className="px-2 py-1.5 font-bold">Plus</th>
            </tr>
          </thead>
          <tbody>
            {QUOTA_FIELDS.map((field) => (
              <tr key={field.key} className="border-t border-border/60">
                <th scope="row" className="py-1.5 pr-2 text-[11px] font-medium text-foreground/85">
                  {L(field.fr, field.en)}
                </th>
                {["guest", "free", "plus"].map((planId) => (
                  <td key={planId} className="px-2 py-1.5">
                    <input
                      type="number"
                      value={plans[planId]?.quotas?.[field.key] ?? 0}
                      onChange={(event) => setQuota(planId, field.key, event.target.value)}
                      aria-label={`${L(field.fr, field.en)} — ${planId}`}
                      className={numberInput}
                    />
                  </td>
                ))}
              </tr>
            ))}
            <tr className="border-t border-border/60">
              <th scope="row" className="py-1.5 pr-2 text-[11px] font-medium text-foreground/85">
                {L("Prix (centimes)", "Price (cents)")}
              </th>
              <td className="px-2 py-1.5">
                <input
                  type="number"
                  value={plans.guest?.price_cents ?? 0}
                  onChange={(event) =>
                    setPlans((prev) => ({ ...prev, guest: { ...prev.guest, price_cents: Number(event.target.value) } }))
                  }
                  aria-label="Prix Invité"
                  className={numberInput}
                />
              </td>
              <td className="px-2 py-1.5">
                <input
                  type="number"
                  value={plans.free?.price_cents ?? 0}
                  onChange={(event) =>
                    setPlans((prev) => ({ ...prev, free: { ...prev.free, price_cents: Number(event.target.value) } }))
                  }
                  aria-label="Prix Free"
                  className={numberInput}
                />
              </td>
              <td className="px-2 py-1.5">
                <input
                  type="number"
                  value={plans.plus?.price_cents ?? 0}
                  onChange={(event) =>
                    setPlans((prev) => ({ ...prev, plus: { ...prev.plus, price_cents: Number(event.target.value) } }))
                  }
                  aria-label="Prix Plus"
                  className={numberInput}
                />
              </td>
            </tr>
          </tbody>
        </table>
      </div>

      <p className="mt-2 text-[10.5px] leading-relaxed text-muted-foreground">
        {L(
          "-1 signifie « sans quota commercial fixe » : le plafond technique de l'offre Plus s'applique alors.",
          "-1 means “no commercial cap”: the Plus plan's technical ceiling then applies.",
        )}
      </p>

      <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {L("Plafonds techniques Plus", "Plus technical ceilings")}
      </p>
      <div className="mt-1.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
        {TECHNICAL_FIELDS.map((field) => (
          <label key={field.key} className="block">
            <span className="block text-[10px] text-muted-foreground">{L(field.fr, field.en)}</span>
            <input
              type="number"
              value={plans.plus?.technical?.[field.key] ?? 0}
              onChange={(event) => setTechnical("plus", field.key, event.target.value)}
              className={`${numberInput} mt-0.5 w-full`}
            />
          </label>
        ))}
      </div>

      <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {L("Réponses générées", "Generated answers")}
      </p>
      <div className="mt-1.5 grid gap-2 sm:grid-cols-2">
        <label className="flex items-center gap-2 text-[11px] text-foreground">
          <input
            type="checkbox"
            checked={Boolean(ai.enabled)}
            onChange={(event) => setAi({ ...ai, enabled: event.target.checked })}
            className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
          />
          {L("Autoriser les appels génératifs", "Allow generative calls")}
        </label>
        <label className="flex items-center gap-2 text-[11px] text-foreground">
          <input
            type="checkbox"
            checked={Boolean(ai.stop_when_budget_reached)}
            onChange={(event) => setAi({ ...ai, stop_when_budget_reached: event.target.checked })}
            className="h-3.5 w-3.5 accent-[hsl(var(--primary))]"
          />
          {L("Arrêt automatique au budget", "Stop automatically at budget")}
        </label>
        {[
          { key: "global_monthly_budget_credits", fr: "Budget mensuel (crédits)", en: "Monthly budget (credits)" },
          { key: "rate_limit_per_minute", fr: "Appels / minute / compte", en: "Calls / minute / account" },
          { key: "credits_per_generation", fr: "Crédits par réponse", en: "Credits per answer" },
        ].map((field) => (
          <label key={field.key} className="block">
            <span className="block text-[10px] text-muted-foreground">{L(field.fr, field.en)}</span>
            <input
              type="number"
              min="0"
              value={ai[field.key] ?? 0}
              onChange={(event) => setAi({ ...ai, [field.key]: Number(event.target.value) })}
              className={`${numberInput} mt-0.5 w-full`}
            />
          </label>
        ))}
      </div>

      <p className="mt-3 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {L("Paiement test", "Test payment")}
      </p>
      <label className="mt-1.5 flex items-start gap-2 text-[11px] text-foreground">
        <input
          type="checkbox"
          checked={Boolean(billing.sandbox_checkout_enabled)}
          onChange={(event) => setBilling({ ...billing, sandbox_checkout_enabled: event.target.checked })}
          className="mt-0.5 h-3.5 w-3.5 accent-[hsl(var(--primary))]"
        />
        <span>
          {L("Autoriser l’activation simulée de l’offre Pro (administrateurs uniquement)", "Allow simulated Pro activation (administrators only)")}
          <span className="mt-0.5 block text-[10px] leading-relaxed text-muted-foreground">
            {L(
              "À décocher avant toute commercialisation : plus aucune offre Plus n'est alors accordée sans vérification du prestataire, y compris pour les abonnements de test existants.",
              "Uncheck before any commercial launch: no Plus plan is then granted without provider verification, including existing test subscriptions.",
            )}
          </span>
        </span>
      </label>

      <button
        type="button"
        onClick={() => onSave({ plans, ai, billing })}
        disabled={busy}
        className={cn(
          "mt-3 inline-flex h-8 items-center gap-1.5 rounded-md bg-primary px-3 text-[11.5px] font-semibold text-primary-foreground disabled:opacity-60",
        )}
      >
        {busy ? <Loader2 className="h-3 w-3 animate-spin" /> : <Save className="h-3 w-3" />}
        {L("Enregistrer les quotas", "Save quotas")}
      </button>
    </div>
  );
}