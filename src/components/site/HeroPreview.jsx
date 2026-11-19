const landmasses = [
  "M60 120c26-22 62-28 96-16 26 9 42 4 64-6 26-11 58-6 74 12 13 15 8 34-10 44-20 11-40 8-58 16-22 9-38 26-64 26-30 0-52-14-70-30-16-14-46-26-32-46z",
  "M330 96c22-14 54-16 78-6 20 8 30 24 22 38-8 15-30 18-48 22-24 5-44 4-60-6-18-11-14-32 8-48z",
  "M420 210c24-12 56-8 76 8 16 13 16 32-2 42-20 11-48 12-70 4-24-9-28-38-4-54z",
  "M150 290c18-12 44-10 58 4 12 12 8 28-8 34-18 7-42 4-56-6-14-11-10-24 6-32z",
];

export default function HeroPreview() {
  return (
    <div className="relative">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-tr from-primary/10 via-transparent to-primary/5 blur-2xl" />
      <div className="overflow-hidden rounded-2xl border border-border bg-card shadow-[0_30px_80px_-40px_rgba(15,35,70,0.45)]">
        {/* window chrome */}
        <div className="flex items-center gap-2 border-b border-border bg-muted/50 px-4 py-2.5">
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <span className="h-2.5 w-2.5 rounded-full bg-foreground/15" />
          <div className="ml-3 flex items-center gap-2 text-[11px] font-semibold text-muted-foreground">
            <span className="rounded-md bg-background px-2 py-0.5 shadow-sm">Croquis — Littoraux et flux</span>
            <span className="hidden rounded-md px-2 py-0.5 sm:inline">Enregistré</span>
          </div>
          <div className="ml-auto flex items-center gap-1.5">
            <span className="rounded-md bg-primary px-2.5 py-1 text-[10px] font-bold text-primary-foreground">Présenter</span>
          </div>
        </div>

        <div className="grid grid-cols-[44px_1fr_112px]">
          {/* left toolbar */}
          <div className="flex flex-col items-center gap-2 border-r border-border bg-card py-3">
            {["map", "circle", "line", "area", "text", "chart"].map((k, i) => (
              <span
                key={k}
                className={`flex h-7 w-7 items-center justify-center rounded-md ${
                  i === 1 ? "bg-primary/12 text-primary" : "bg-muted/60 text-muted-foreground"
                }`}
              >
                <span className="h-2.5 w-2.5 rounded-[3px] border border-current" />
              </span>
            ))}
          </div>

          {/* canvas */}
          <div className="relative bg-[#f7f9fc] p-3 dark:bg-[#0d1524]">
            <svg viewBox="0 0 560 340" className="h-full w-full">
              <defs>
                <pattern id="heroGrid" width="20" height="20" patternUnits="userSpaceOnUse">
                  <path d="M20 0H0V20" fill="none" stroke="#93a4bd" strokeOpacity="0.18" strokeWidth="0.6" />
                </pattern>
                <linearGradient id="heroOcean" x1="0" y1="0" x2="1" y2="1">
                  <stop offset="0%" stopColor="#dce9f7" />
                  <stop offset="100%" stopColor="#cfe0f3" />
                </linearGradient>
                <marker id="heroArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
                  <path d="M0 0 L10 5 L0 10 z" fill="#1d4ed8" />
                </marker>
              </defs>
              <rect x="0" y="0" width="560" height="340" fill="url(#heroOcean)" rx="6" />
              <rect x="0" y="0" width="560" height="340" fill="url(#heroGrid)" rx="6" />
              {landmasses.map((d, i) => (
                <path
                  key={i}
                  d={d}
                  fill={i === 2 ? "#c9d8e9" : "#dbe6f2"}
                  stroke="#8ea7c4"
                  strokeWidth="1"
                />
              ))}
              {/* highlighted territories */}
              <path d={landmasses[0]} fill="#1d4ed8" fillOpacity="0.14" stroke="#1d4ed8" strokeWidth="1.4" />
              <path d={landmasses[2]} fill="#0e9f6e" fillOpacity="0.16" stroke="#0e9f6e" strokeWidth="1.2" />
              {/* flows */}
              <path d="M120 150 C 220 90, 300 210, 452 214" fill="none" stroke="#1d4ed8" strokeWidth="2.4" markerEnd="url(#heroArrow)" />
              <path d="M96 176 C 190 220, 300 120, 410 120" fill="none" stroke="#0e9f6e" strokeWidth="1.8" strokeDasharray="5 4" markerEnd="url(#heroArrow)" />
              {/* cities */}
              {[
                [126, 148, 7],
                [330, 128, 5],
                [452, 214, 6],
                [188, 302, 4],
              ].map(([cx, cy, r], i) => (
                <g key={i}>
                  <circle cx={cx} cy={cy} r={r} fill="#0b1b33" />
                  <circle cx={cx} cy={cy} r={r + 3.5} fill="none" stroke="#0b1b33" strokeOpacity="0.25" />
                </g>
              ))}
              {/* legend */}
              <g transform="translate(24 232)">
                <rect width="150" height="86" rx="8" fill="#ffffff" stroke="#dbe3ee" />
                <text x="12" y="20" fontSize="9" fontWeight="700" fill="#0b1b33" fontFamily="Manrope, sans-serif">
                  Légende
                </text>
                <rect x="12" y="30" width="12" height="8" fill="#1d4ed8" fillOpacity="0.35" stroke="#1d4ed8" />
                <text x="32" y="38" fontSize="8" fill="#3d4d63" fontFamily="Manrope, sans-serif">
                  Espace littoral
                </text>
                <line x1="12" y1="52" x2="24" y2="52" stroke="#1d4ed8" strokeWidth="2" />
                <text x="32" y="55" fontSize="8" fill="#3d4d63" fontFamily="Manrope, sans-serif">
                  Flux touristiques
                </text>
                <line x1="12" y1="68" x2="24" y2="68" stroke="#0e9f6e" strokeWidth="1.6" strokeDasharray="4 3" />
                <text x="32" y="71" fontSize="8" fill="#3d4d63" fontFamily="Manrope, sans-serif">
                  Flux migratoires
                </text>
              </g>
            </svg>

            {/* floating chips */}
            <div className="absolute right-4 top-4 flex flex-col gap-1.5">
              <span className="rounded-full border border-border bg-card/95 px-2.5 py-1 text-[10px] font-semibold text-foreground/70 shadow-sm">
                Zoom 140 %
              </span>
              <span className="rounded-full border border-border bg-card/95 px-2.5 py-1 text-[10px] font-semibold text-foreground/70 shadow-sm">
                Grille active
              </span>
            </div>
          </div>

          {/* right panel */}
          <div className="hidden flex-col gap-2.5 border-l border-border bg-card p-2.5 sm:flex">
            <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Calques</span>
            {["Fond de carte", "Territoires", "Métropoles", "Flux", "Légende"].map((l, i) => (
              <div
                key={l}
                className={`flex items-center gap-1.5 rounded-md px-1.5 py-1 text-[9px] ${
                  i === 3 ? "bg-primary/10 font-semibold text-primary" : "text-muted-foreground"
                }`}
              >
                <span className="h-1.5 w-1.5 rounded-full bg-current" />
                <span className="truncate">{l}</span>
              </div>
            ))}
            <div className="mt-auto rounded-md bg-muted/60 p-2">
              <span className="text-[9px] font-bold uppercase tracking-wider text-muted-foreground">Étapes</span>
              <div className="mt-1.5 flex gap-1">
                {[1, 2, 3, 4].map((n) => (
                  <span
                    key={n}
                    className={`flex h-4 w-4 items-center justify-center rounded text-[8px] font-bold ${
                      n === 2 ? "bg-primary text-primary-foreground" : "bg-background text-muted-foreground"
                    }`}
                  >
                    {n}
                  </span>
                ))}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}