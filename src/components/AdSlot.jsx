import { useAuth } from "@/lib/AuthContext";
import { useQuery } from "@tanstack/react-query";
import { useServerFn } from "@tanstack/react-start";
import { getMyPlanUsage } from "@/lib/billing-fns";
// House-ad demonstration only; no external scripts, tracking or paid delivery.
const DEMO_ENABLED = true;
const PLACEMENTS = new Set(["home","dashboard","templates","discover","tools"]);
export default function AdSlot({ placement, lang = "fr" }) {
  const {user,isLoadingAuth,authError} = useAuth();
  const loadPlan = useServerFn(getMyPlanUsage);
  const plan = useQuery({queryKey:["ad-demo-plan",user?.id],queryFn:()=>loadPlan(),enabled:!!user?.id,staleTime:60000});
  // Administrators may inspect mock placements even on paid/test accounts. No real ads are served.
  const adminPreview = user?.role === "admin";
  if (!DEMO_ENABLED || !PLACEMENTS.has(placement) || (!adminPreview && (isLoadingAuth || authError || (user && (plan.isError || plan.data?.plan !== "free"))))) return null;
  const L = (fr,en) => lang === "en" ? en : fr;
  return <aside aria-label={L("Publicité de démonstration","Demo advertisement")} className={placement==="dashboard"?"my-4 w-full xl:my-0 xl:w-52 xl:shrink-0":"my-4 mx-auto w-full max-w-2xl col-span-full"}>
    <p className="mb-1 text-[10px] text-muted-foreground">{L("Publicité · Démonstration","Advertisement · Demo")}</p>
    <div className={"relative isolate flex min-h-24 items-center justify-between gap-3 overflow-hidden rounded-xl bg-slate-950 p-3 text-white sm:p-4 "+(placement==="dashboard"?"xl:min-h-40 xl:flex-col xl:justify-center xl:text-center":"")}>
      <div aria-hidden="true" className="absolute -right-8 -top-12 h-48 w-48 rounded-full bg-cyan-500/30 blur-2xl"/>
      <div className="relative z-10 min-w-0"><p className="text-[10px] uppercase tracking-widest text-cyan-200">Pontvale</p><p className="text-xl font-extrabold">Culturstein</p><p className="mt-1 text-sm text-slate-200">{L("Réveillez votre génie.","Unleash your genius.")}</p></div>
      <span aria-hidden="true" className="relative z-10 shrink-0 rounded-full bg-white px-3 py-1.5 text-xs font-semibold text-slate-950">{L("Aperçu","Preview")}</span>
    </div>
  </aside>;
}
