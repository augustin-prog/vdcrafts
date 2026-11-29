import { MousePointer2, Hand, Type, Pencil, Square, Circle, Map as MapIcon, Shapes, Play, Check } from "lucide-react";

const land = [
  "M60 120c26-22 62-28 96-16 26 9 42 4 64-6 26-11 58-6 74 12 13 15 8 34-10 44-20 11-40 8-58 16-22 9-38 26-64 26-30 0-52-14-70-30-16-14-46-26-32-46z",
  "M330 96c22-14 54-16 78-6 20 8 30 24 22 38-8 15-30 18-48 22-24 5-44 4-60-6-18-11-14-32 8-48z",
  "M420 210c24-12 56-8 76 8 16 13 16 32-2 42-20 11-48 12-70 4-24-9-28-38-4-54z",
  "M150 290c18-12 44-10 58 4 12 12 8 28-8 34-18 7-42 4-56-6-14-11-10-24 6-32z",
];

export default function HeroPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-4 -z-10 rounded-2xl bg-primary/5 blur-2xl" />
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-float">
        {/* barre supérieure de l'application */}
        <div className="flex h-9 items-center gap-2 border-b border-border bg-card px-2.5">
          <span className="flex h-5 w-5 items-center justify-center rounded-[5px] bg-brand">
            <span className="h-2 w-2 rounded-full bg-brand-cyan" />
          </span>
          <span className="truncate text-[10px] font-semibold text-foreground">Littoraux et flux</span>
          <span className="ml-1 hidden items-center gap-1 rounded-full bg-success/10 px-1.5 py-0.5 text-[8px] font-semibold text-success sm:flex">
            <Check className="h-2 w-2" /> Enregistré
          </span>
          <span className="ml-auto flex items-center gap-1">
            <span className="hidden rounded bg-muted px-1.5 py-0.5 text-[8px] font-semibold text-muted-foreground sm:block">
              Aperçu
            </span>
            <span className="flex items-center gap-1 rounded bg-primary px-2 py-1 text-[8px] font-bold text-primary-foreground">
              <Play className="h-2 w-2" /> Présenter
            </span>
          </span>
        </div>

        <div className="grid grid-cols-[34px_1fr_104px]">
          {/* rail d'outils */}
          <div className="flex flex-col items-center gap-1 border-r border-border bg-card py-2">
            {[MousePointer2, Hand, Pencil, Square, Circle, Type, Shapes, MapIcon].map((Icon, i) => (
              <span
                key={i}
                className={`flex h-6 w-6 items-center justify-center rounded ${
                  i === 0 ? "bg-brand-cyan/15 text-brand-cyan-ink" : "text-muted-foreground"
                }`}
              >
                <Icon className="h-3 w-3" />
              </span>
            ))}
          </div>

          {/* plan de travail */}
          <div className="relative bg-workspace p-3">
            <svg viewBox="0 0 560 320" className="h-full w-full rounded-md bg-white shadow-sm">
              <defs>
                <linearGradient id="hpOcean" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#eef4fa" />
                  <stop offset="100%" stopColor="#e4edf7" />
                </linearGradient>
                <marker id="hpArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M0 0 L10 5 L0 10 z" fill="#2475ED" />
                </marker>
                <pattern id="hpGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M20 0H0V20" fill="none" stroke="#94A3B8" strokeOpacity="0.14" strokeWidth="0.6" />
                </pattern>
              </defs>
              <rect width="560" height="320" fill="url(#hpOcean)" />
              <rect width="560" height="320" fill="url(#hpGrid)" />
              {land.map((d, i) => (
                <path key={i} d={d} fill="#dbe6f2" stroke="#9DB2C9" strokeWidth="1" />
              ))}
              <path d={land[0]} fill="#2475ED" fillOpacity="0.12" stroke="#2475ED" strokeWidth="1.4" />
              <path d={land[2]} fill="#12CBE8" fillOpacity="0.14" stroke="#12CBE8" strokeWidth="1.2" />
              <path d="M120 150 C 220 90, 300 210, 452 214" fill="none" stroke="#2475ED" strokeWidth="2.2" markerEnd="url(#hpArrow)" />
              <path d="M96 176 C 190 220, 300 120, 410 120" fill="none" stroke="#12CBE8" strokeWidth="1.8" strokeDasharray="5 4" markerEnd="url(#hpArrow)" />
              {[
                [126, 148, 6],
                [330, 128, 4.5],
                [452, 214, 5.5],
              ].map(([cx, cy, r], i) => (
                <g key={i}>
                  <circle cx={cx} cy={cy} r={r} fill="#0F172A" />
                  <circle cx={cx} cy={cy} r={r + 3.5} fill="none" stroke="#0F172A" strokeOpacity="0.2" />
                </g>
              ))}
              <g transform="translate(20 214)">
                <rect width="156" height="88" rx="6" fill="#ffffff" stroke="#E2E8F0" />
                <text x="11" y="18" fontSize="9" fontWeight="700" fill="#0F172A" fontFamily="Inter, sans-serif">
                  Légende
                </text>
                <rect x="11" y="27" width="11" height="8" fill="#2475ED" fillOpacity="0.35" stroke="#2475ED" />
                <text x="29" y="34" fontSize="8" fill="#64748B" fontFamily="Inter, sans-serif">
                  Espace littoral
                </text>
                <line x1="11" y1="48" x2="22" y2="48" stroke="#2475ED" strokeWidth="2" />
                <text x="29" y="51" fontSize="8" fill="#64748B" fontFamily="Inter, sans-serif">
                  Flux touristiques
                </text>
                <line x1="11" y1="64" x2="22" y2="64" stroke="#12CBE8" strokeWidth="1.6" strokeDasharray="4 3" />
                <text x="29" y="67" fontSize="8" fill="#64748B" fontFamily="Inter, sans-serif">
                  Flux migratoires
                </text>
              </g>
              {/* sélection discrète */}
              <rect x="404" y="196" width="96" height="36" fill="none" stroke="#2475ED" strokeWidth="1" strokeDasharray="4 3" />
              {[
                [404, 196],
                [500, 196],
                [404, 232],
                [500, 232],
              ].map(([x, y], i) => (
                <rect key={i} x={x - 2.5} y={y - 2.5} width="5" height="5" fill="#ffffff" stroke="#2475ED" strokeWidth="1" />
              ))}
            </svg>
            <div className="absolute right-3 top-3 flex flex-col gap-1">
              <span className="rounded border border-border bg-card/95 px-1.5 py-0.5 text-[8px] font-semibold text-muted-foreground shadow-sm">
                100 %
              </span>
            </div>
          </div>

          {/* panneau de propriétés */}
          <div className="hidden flex-col gap-2 border-l border-border bg-card p-2 sm:flex">
            <span className="text-[8px] font-bold uppercase tracking-wider text-muted-foreground">Propriétés</span>
            <div className="space-y-1">
              <div className="h-1.5 w-12 rounded-full bg-muted" />
              <div className="h-4 rounded border border-border bg-background" />
            </div>
            <div className="space-y-1">
              <div className="h-1.5 w-10 rounded-full bg-muted" />
              <div className="flex gap-1">
                <span className="h-4 flex-1 rounded border border-border bg-background" />
                <span className="h-4 flex-1 rounded border border-border bg-background" />
              </div>
            </div>
            <span className="mt-1 text-[8px] font-bold uppercase tracking-wider text-muted-foreground">Calques</span>
            {["Fond de carte", "Territoires", "Flux", "Légende"].map((l, i) => (
              <div key={l} className="flex items-center gap-1">
                <span className={`h-1.5 w-1.5 rounded-full ${i === 2 ? "bg-brand-cyan" : "bg-border"}`} />
                <span className={`truncate text-[8px] ${i === 2 ? "font-semibold text-foreground" : "text-muted-foreground"}`}>
                  {l}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* barre inférieure : pages et étapes */}
        <div className="flex items-center gap-1.5 border-t border-border bg-card px-2 py-1.5">
          {[1, 2, 3].map((n) => (
            <span
              key={n}
              className={`flex h-6 w-9 items-center justify-center rounded border text-[8px] font-semibold ${
                n === 1 ? "border-primary bg-primary/5 text-primary" : "border-border text-muted-foreground"
              }`}
            >
              {n}
            </span>
          ))}
          <span className="ml-auto flex items-center gap-1">
            {[1, 2, 3, 4].map((n) => (
              <span
                key={n}
                className={`flex h-4 w-4 items-center justify-center rounded text-[8px] font-bold ${
                  n === 2 ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground"
                }`}
              >
                {n}
              </span>
            ))}
          </span>
        </div>
      </div>
    </div>
  );
}