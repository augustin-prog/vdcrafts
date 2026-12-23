import { useState } from "react";
export default function AdvertisingAdmin({ lang = "fr" }) {
  const [preview, setPreview] = useState(false);
  const L = (fr, en) => lang === "en" ? en : fr;
  return <section className="my-4 space-y-3 rounded-xl border border-border bg-card p-4">
    <h2 className="font-semibold">{L("Publicité", "Advertising")}</h2>
    <p className="text-sm font-medium">{L("Diffusion verrouillée — aucune annonce réelle", "Delivery locked — no real ads")}</p>
    <p className="text-sm text-muted-foreground">{L("Modèles · Découvrir", "Templates · Discover")}</p>
    <button type="button" aria-expanded={preview} onClick={() => setPreview(v => !v)} className="rounded-md border border-border px-3 py-2 text-sm">{preview ? L("Masquer la simulation", "Hide simulation") : L("Afficher la simulation", "Show simulation")}</button>
    {preview && <aside className="flex min-h-24 items-center justify-center rounded-xl border border-dashed border-border bg-muted p-4 text-center text-xs text-muted-foreground">{L("Aperçu publicitaire — aucune annonce réelle", "Advertising preview — no real ad")}</aside>}
    <ul className="list-disc space-y-1 pl-5 text-xs text-muted-foreground">
      <li>{L("Compte adulte et validation du site requis.", "Adult account and site approval required.")}</li>
      <li>{L("CMP certifiée Google à configurer avant toute diffusion.", "Google-certified CMP must be configured before delivery.")}</li>
      <li>{L("Aucun ciblage personnalisé ; exclure les mineurs et les âges inconnus par défaut.", "No personalized targeting; exclude minors and unknown ages by default.")}</li>
      <li>{L("Vérifier les droits des abonnés, ads.txt et la politique de confidentialité avant activation.", "Verify subscriber entitlements, ads.txt and privacy policy before activation.")}</li>
    </ul>
  </section>;
}
