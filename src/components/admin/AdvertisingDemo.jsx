import { useState } from "react";
export default function AdvertisingDemo({lang="fr"}) {
 const [format,setFormat]=useState("banner");
 const L=(fr,en)=>lang==="en"?en:fr;
 return <div className="space-y-2">
 <div className="flex flex-wrap gap-2">{["banner","motion"].map(f=><button key={f} type="button" aria-pressed={format===f} onClick={()=>setFormat(f)} className="rounded-md border border-border px-3 py-2 text-xs">{f==="banner"?L("Bannière","Banner"):L("Animation courte","Short animation")}</button>)}</div>
 <div className="mx-auto w-full max-w-xl">
 <p className="mb-1 text-[10px] text-muted-foreground">{L("Publicité fictive · simulation interne","Mock ad · internal preview")}</p>
 <div className={"relative isolate flex overflow-hidden rounded-xl bg-slate-950 text-white "+(format==="banner"?"min-h-28 items-center":"aspect-video items-center justify-center")}>
 <div aria-hidden="true" className={"absolute -right-8 -top-12 h-48 w-48 rounded-full bg-cyan-500/30 blur-2xl "+(format==="motion"?"motion-safe:animate-pulse":"")}/>
 <div className={"relative z-10 p-5 "+(format==="motion"?"text-center":"")}>
 <p className="text-[10px] uppercase tracking-widest text-cyan-200">Pontvale</p>
 <p className={"font-extrabold "+(format==="motion"?"text-3xl motion-safe:animate-pulse":"text-xl")}>Culturstein</p>
 <p className="mt-1 text-sm text-slate-200">{L("Réveillez votre génie.","Unleash your genius.")}</p>
 <span className="mt-3 inline-block rounded-full bg-white px-3 py-1 text-xs font-semibold text-slate-950">{L("Découvrir","Discover")}</span>
 </div></div></div></div>;
}
