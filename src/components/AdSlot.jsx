// Local layout preview only. No provider, tracking, cookies or network calls.
// Keep production disabled until publisher approval, consent and audience checks.
const PREVIEW_ENABLED = false;
const PLACEMENTS = new Set(["templates","discover"]);
export default function AdSlot({ placement, lang = "fr" }) {
  if (!PREVIEW_ENABLED || !import.meta.env.DEV || !PLACEMENTS.has(placement)) return null;
  return <aside aria-label={lang === "en" ? "Advertising preview" : "Aperçu publicitaire"} className="my-4 flex min-h-24 items-center justify-center rounded-xl border border-dashed border-border bg-muted p-4 text-center text-xs text-muted-foreground">
    {lang === "en" ? "Advertising preview — no real ad" : "Aperçu publicitaire — aucune annonce réelle"}
  </aside>;
}
