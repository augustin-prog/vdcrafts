import { useEffect, useState } from "react";
import { BarChart3, Layers, MousePointer2, Palette, Pause, Play, RotateCcw, Type } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";

const COLORS = ["#2475ED", "#12CBE8", "#28C98B", "#FACC35", "#8B5CF6", "#FB923C"];
const VALUES = [32, 54, 43, 76, 62, 92];

export default function HeroVisual() {
  const { lang } = useLang();
  const en = lang === "en";
  const L = (fr, enText) => en ? enText : fr;
  const [stage, setStage] = useState(0);
  const [playing, setPlaying] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(prefers-reduced-motion: reduce)");
    if (media.matches) setStage(3);
    else setPlaying(true);
  }, []);

  useEffect(() => {
    if (!playing) return;
    if (stage === 3) {
      setPlaying(false);
      return;
    }
    const timer = window.setTimeout(() => setStage(s => Math.min(3, s + 1)), 1350);
    return () => window.clearTimeout(timer);
  }, [playing, stage]);

  const replay = () => { setStage(0); setPlaying(true); };
  const labels = [L("Page vierge", "Blank page"), L("Structure", "Structure"), L("Données", "Data"), L("Personnalisation", "Customisation")];
  const Tool = [MousePointer2, Type, BarChart3, Palette][stage];

  return (
    <div className="relative min-w-0">
      <div aria-hidden="true" className="pointer-events-none absolute -inset-4 -z-10 rounded-[2rem] bg-gradient-to-br from-brand-blue/20 via-brand-green/15 to-brand-violet/20 blur-2xl" />
      <div className="relative overflow-hidden rounded-2xl border border-border bg-card shadow-xl">
        <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-3 sm:px-4">
          <div className="flex min-w-0 items-center gap-2">
            <Layers className="h-4 w-4 shrink-0 text-brand-blue-ink" />
            <span className="truncate text-sm font-semibold text-foreground">{L("Une idée prend forme", "An idea takes shape")}</span>
          </div>
          <span className="shrink-0 rounded-full bg-brand-green/15 px-2 py-1 text-[10px] font-semibold text-brand-green-ink">{L("Aperçu animé", "Animated preview")}</span>
        </div>
        <div className="flex gap-2 bg-workspace p-2 sm:gap-3 sm:p-4">
          <div aria-hidden="true" className="flex shrink-0 flex-col gap-2 rounded-xl border border-border bg-card p-1.5 sm:p-2">
            {[MousePointer2, Type, BarChart3, Palette].map((Icon, i) => <span key={i} className={"flex h-8 w-8 items-center justify-center rounded-lg " + (i === stage ? "bg-primary text-primary-foreground" : "text-muted-foreground")}><Icon className="h-4 w-4" /></span>)}
          </div>
          <div className="min-w-0 flex-1 rounded-xl border border-slate-200 bg-white p-3 sm:p-4">
            <svg viewBox="0 0 300 216" role="img" aria-label={labels[stage]} className="block h-auto w-full">
              {stage === 0 && <text x="150" y="108" textAnchor="middle" fill="#64748b" fontSize="13">{labels[0]}</text>}
              <g style={{ opacity: stage >= 1 ? 1 : 0 }} className="transition-opacity duration-500 motion-reduce:transition-none">
                <text x="22" y="28" fill="#17243C" fontSize="17" fontWeight="700">{L("Un projet en chiffres", "A project in numbers")}</text>
                <text x="22" y="46" fill="#64748b" fontSize="10">{L("Exemple de données", "Sample data")}</text>
                {[78,110,142,174].map(y => <path key={y} d={"M22 " + y + " H280"} stroke="#e2e8f0" strokeDasharray="3 4" />)}
                <path d="M22 65 V174 H280" stroke="#94a3b8" fill="none" />
              </g>
              {VALUES.map((v, i) => {
                const h = stage >= 2 ? v : 0;
                return <g key={i}>
                  <rect x={31+i*41} y={174-h} height={h} width="27" rx="4" fill={stage >= 3 ? COLORS[i] : "#2475ED"} className="transition-all duration-500 motion-reduce:transition-none" />
                  {stage >= 2 && <text x={44.5+i*41} y="187" fontSize="9" textAnchor="middle" fill="#64748b">{String.fromCharCode(65+i)}</text>}
                </g>;
              })}
              <g style={{ opacity: stage >= 3 ? 1 : 0 }} className="transition-opacity duration-500 motion-reduce:transition-none">
                <rect x="22" y="196" width="258" height="16" rx="6" fill="#eff6ff" />
                <text x="151" y="207" textAnchor="middle" fontSize="10" fontWeight="600" fill="#1d4ed8">{L("Graphique personnalisé", "Customised chart")}</text>
              </g>
            </svg>
          </div>
        </div>
        <div className="space-y-3 border-t border-border px-3 py-3 sm:px-4">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2 text-sm font-medium text-foreground"><Tool className="h-4 w-4 text-primary" /><span aria-live={playing ? "off" : "polite"}>{labels[stage]}</span></div>
            <div className="flex items-center gap-1">
              <button type="button" onClick={replay} aria-label={L("Rejouer", "Replay")} title={L("Rejouer", "Replay")} className="flex h-9 w-9 items-center justify-center rounded-lg border border-border hover:bg-accent"><RotateCcw className="h-4 w-4" /></button>
              <button type="button" onClick={() => { if (playing) setPlaying(false); else if (stage === 3) replay(); else setPlaying(true); }} aria-label={playing ? L("Mettre en pause", "Pause") : L("Lire", "Play")} className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground hover:bg-primary/90">{playing ? <Pause className="h-4 w-4" /> : <Play className="h-4 w-4" />}</button>
            </div>
          </div>
          <div className="grid grid-cols-4 gap-1.5">
            {labels.map((label, i) => <button key={i} type="button" onClick={() => { setPlaying(false); setStage(i); }} aria-label={label} aria-pressed={i === stage} title={label} className="group flex min-h-7 items-center rounded-md focus-visible:outline focus-visible:outline-2 focus-visible:outline-primary"><span className={"h-1.5 w-full rounded-full transition-colors " + (i <= stage ? "bg-primary" : "bg-muted")} /></button>)}
          </div>
        </div>
      </div>
    </div>
  );
}
