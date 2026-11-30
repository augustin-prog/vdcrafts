import { useState } from "react";
import { BarChart3, FlaskConical, Map as MapIcon, RotateCcw } from "lucide-react";
import InteractiveDemo from "./InteractiveDemo";
import { DEMOS } from "@/lib/siteContent";
import { useLang } from "@/lib/i18n/LanguageContext";
import { cn } from "@/lib/utils";

const ICONS = { map: MapIcon, science: FlaskConical, chart: BarChart3 };

function ScienceDemo() {
  const { lang } = useLang();
  const [stage, setStage] = useState(1);
  const nodes = [
    { x: 70, y: 70, label: lang === "en" ? "Energy" : "Énergie" },
    { x: 230, y: 60, label: lang === "en" ? "Producer" : "Producteur" },
    { x: 250, y: 170, label: lang === "en" ? "Consumer" : "Consommateur" },
    { x: 80, y: 180, label: lang === "en" ? "Decomposer" : "Décomposeur" },
  ];
  return (
    <div>
      <div className="relative overflow-hidden rounded-lg border border-border bg-workspace">
        <svg viewBox="0 0 320 240" className="h-full w-full">
          <defs>
            <marker id="demo-arrow" markerWidth="7" markerHeight="7" refX="5" refY="3.5" orient="auto">
              <path d="M0 0 L7 3.5 L0 7 Z" fill="hsl(var(--brand-violet))" />
            </marker>
          </defs>
          {nodes.map((node, index) => (
            <g key={node.label} opacity={index < stage ? 1 : 0.18} style={{ transition: "opacity 320ms ease" }}>
              <circle cx={node.x + 26} cy={node.y + 18} r="24" fill="hsl(var(--brand-cyan) / 0.16)" stroke="hsl(var(--brand-cyan-ink) / 0.65)" strokeWidth="1.4" />
              <text x={node.x + 26} y={node.y + 22} textAnchor="middle" fontSize="8.5" fontWeight="600" fill="hsl(var(--foreground))">
                {node.label}
              </text>
            </g>
          ))}
          {[
            "M104 82 C 150 60, 190 58, 222 68",
            "M262 96 C 276 120, 274 146, 268 160",
            "M226 192 C 180 210, 140 206, 112 196",
            "M70 158 C 58 132, 58 108, 66 94",
          ].map((path, index) => (
            <path
              key={path}
              d={path}
              fill="none"
              stroke="hsl(var(--brand-violet))"
              strokeWidth="1.8"
              markerEnd="url(#demo-arrow)"
              opacity={index < stage - 1 ? 1 : 0.15}
              style={{ transition: "opacity 320ms ease" }}
            />
          ))}
        </svg>
      </div>
      <DemoControls stage={stage} setStage={setStage} max={5} />
    </div>
  );
}

function ChartDemo() {
  const { lang } = useLang();
  const [stage, setStage] = useState(1);
  const bars = [
    { label: lang === "en" ? "North" : "Nord", value: 42, tone: "hsl(var(--brand-blue) / 0.8)" },
    { label: lang === "en" ? "South" : "Sud", value: 66, tone: "hsl(var(--brand-cyan) / 0.8)" },
    { label: lang === "en" ? "East" : "Est", value: 54, tone: "hsl(var(--brand-green) / 0.8)" },
    { label: lang === "en" ? "West" : "Ouest", value: 30, tone: "hsl(var(--brand-yellow) / 0.85)" },
  ];
  return (
    <div>
      <div className="relative overflow-hidden rounded-lg border border-border bg-card p-3">
        <p className="text-[10.5px] font-semibold text-foreground">
          {lang === "en" ? "Share by area (example data)" : "Répartition par zone (données d'exemple)"}
        </p>
        <svg viewBox="0 0 300 190" className="mt-1 h-full w-full">
          <line x1="28" y1="160" x2="288" y2="160" stroke="hsl(var(--border))" />
          <line x1="28" y1="14" x2="28" y2="160" stroke="hsl(var(--border))" />
          {bars.map((bar, index) => {
            const height = (bar.value / 80) * 132;
            const shown = index < stage;
            return (
              <g key={bar.label} opacity={shown ? 1 : 0.15} style={{ transition: "opacity 320ms ease" }}>
                <rect
                  x={48 + index * 60}
                  y={160 - (shown ? height : 4)}
                  width="34"
                  height={shown ? height : 4}
                  rx="3"
                  fill={bar.tone}
                  style={{ transition: "all 420ms cubic-bezier(.22,1,.36,1)" }}
                />
                <text x={65 + index * 60} y={174} textAnchor="middle" fontSize="8.5" fill="hsl(var(--muted-foreground))">
                  {bar.label}
                </text>
                {shown ? (
                  <text x={65 + index * 60} y={156 - height} textAnchor="middle" fontSize="9" fontWeight="700" fill="hsl(var(--foreground))">
                    {bar.value}
                  </text>
                ) : null}
              </g>
            );
          })}
          {stage >= 5 ? (
            <text x="158" y="34" textAnchor="middle" fontSize="9" fontWeight="600" fill="hsl(var(--brand-violet-ink))">
              {lang === "en" ? "South is the largest share" : "Le Sud est la part la plus forte"}
            </text>
          ) : null}
        </svg>
      </div>
      <DemoControls stage={stage} setStage={setStage} max={5} />
    </div>
  );
}

function DemoControls({ stage, setStage, max }) {
  const { lang } = useLang();
  return (
    <div className="mt-2 flex items-center gap-2">
      <button
        type="button"
        onClick={() => setStage((value) => Math.min(max, value + 1))}
        disabled={stage >= max}
        className="rounded-md bg-primary px-2.5 py-1.5 text-[11px] font-semibold text-primary-foreground disabled:opacity-40"
      >
        {lang === "en" ? "Next step" : "Étape suivante"}
      </button>
      <button
        type="button"
        onClick={() => setStage(1)}
        className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1.5 text-[11px] font-semibold text-muted-foreground hover:bg-muted"
      >
        <RotateCcw className="h-3 w-3" /> {lang === "en" ? "Reset" : "Recommencer"}
      </button>
      <span className="ml-auto text-[10.5px] text-muted-foreground">
        {stage}/{max}
      </span>
    </div>
  );
}

export default function DemoShowcase() {
  const { tx } = useLang();
  const [active, setActive] = useState("map");

  return (
    <div className="rounded-xl border border-border bg-card p-3 shadow-card sm:p-4">
      <div className="flex flex-wrap gap-1.5">
        {DEMOS.map((demo) => {
          const Icon = ICONS[demo.id];
          return (
            <button
              key={demo.id}
              type="button"
              onClick={() => setActive(demo.id)}
              aria-pressed={active === demo.id}
              className={cn(
                "inline-flex items-center gap-1.5 rounded-md px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
                active === demo.id ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground",
              )}
            >
              <Icon className="h-3.5 w-3.5" /> {tx(demo.title)}
            </button>
          );
        })}
      </div>

      <div className="mt-3">
        {active === "map" ? <InteractiveDemo /> : null}
        {active === "science" ? <ScienceDemo /> : null}
        {active === "chart" ? <ChartDemo /> : null}
      </div>

      <p className="mt-3 text-[11.5px] leading-relaxed text-muted-foreground">
        {tx(DEMOS.find((demo) => demo.id === active)?.text)}
      </p>
    </div>
  );
}