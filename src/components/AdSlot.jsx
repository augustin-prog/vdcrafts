// House-ad demonstration only; no external scripts, tracking or paid delivery.
const DEMO_ENABLED = true;
const PLACEMENTS = new Set(["templates","discover"]);
export default function AdSlot({ placement, lang = "fr" }) {
  if (!DEMO_ENABLED || !PLACEMENTS.has(placement)) return null;
  const L = (fr,en) => lang === "en" ? en : fr;
  return <aside aria-label={L("Publicité de démonstration","Demo advertisement")} className="my-4 mx-auto w-full max-w-2xl">
    <p className="mb-1 text-[10px] text-muted-foreground">{L("Publicité · Démonstration","Advertisement · Demo")}</p>
    <div className="relative isolate flex min-h-28 items-center justify-between gap-3 overflow-hidden rounded-xl bg-slate-950 p-4 text-white sm:p-5">
      <div aria-hidden="true" className="absolute -right-8 -top-12 h-48 w-48 rounded-full bg-cyan-500/30 blur-2xl"/>
      <div className="relative z-10 min-w-0"><p className="text-[10px] uppercase tracking-widest text-cyan-200">Pontvale</p><p className="text-xl font-extrabold">Culturstein</p><p className="mt-1 text-sm text-slate-200">{L("Réveillez votre génie.","Unleash your genius.")}</p></div>
      <span aria-hidden="true" className="relative z-10 shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-950">{L("Découvrir","Discover")}</span>
    </div>
  </aside>;
}
