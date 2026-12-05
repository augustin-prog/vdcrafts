import { Layers, Play } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";

export default function HeroVisual() {
  const { lang } = useLang();
  const en = lang === "en";

  const colors = [
    "#2475ED",
    "#12CBE8",
    "#28C98B",
    "#FACC35",
    "#8B5CF6",
    "#FB923C",
  ];

  const card = "rounded-xl border border-border bg-card p-4 shadow-sm";

  return (
    <div className="relative select-none">
      <div className="pointer-events-none absolute -inset-5 rounded-3xl bg-gradient-to-br from-brand-cyan/20 via-brand-green/10 to-brand-violet/20 blur-2xl" />

      <div className="relative overflow-hidden rounded-2xl border border-border bg-background shadow-xl">
        <div className="flex items-center gap-2 border-b border-border bg-card px-4 py-3">
          <span className="h-2 w-2 rounded-full bg-red-400" />
          <span className="h-2 w-2 rounded-full bg-yellow-400" />
          <span className="h-2 w-2 rounded-full bg-green-400" />

          <span className="ml-2 flex items-center gap-1.5 text-xs font-medium text-muted-foreground">
            <Layers className="h-3.5 w-3.5" />
            {en ? "Creative workspace" : "Espace créatif"}
          </span>

          <Play className="ml-auto h-4 w-4 text-brand-violet-ink" />
        </div>

        <div className="grid grid-cols-2 gap-3 p-3 sm:gap-4 sm:p-4">

          <div className={card}>
            <h3 className="mb-3 text-xs font-bold text-brand-blue-ink sm:text-sm">
              {en ? "Charts" : "Graphiques"}
            </h3>

            <svg viewBox="0 0 180 100" className="w-full" aria-hidden="true">
              <path d="M10 8 V90 H175" fill="none" stroke="hsl(var(--border))" strokeWidth="1.5" />
              {[28, 48, 36, 68, 56, 76].map((h, i) => (
                <rect
                  key={i}
                  x={17 + i * 26}
                  y={90 - h}
                  width="17"
                  height={h}
                  rx="3"
                  fill={colors[i]}
                />
              ))}
            </svg>
          </div>

          <div className={card}>
            <h3 className="mb-3 text-xs font-bold text-brand-violet-ink sm:text-sm">
              {en ? "Organisation" : "Organisation"}
            </h3>

            <svg viewBox="0 0 180 100" className="w-full" aria-hidden="true">
              <path
                d="M90 28 V48 H30 V66 M90 48 V66 M90 48 H150 V66"
                fill="none"
                stroke="hsl(var(--muted-foreground))"
                strokeWidth="1.5"
              />
              <rect x="57" y="4" width="66" height="24" rx="6" fill="#8B5CF6" />
              {[0, 1, 2].map((i) => (
                <rect
                  key={i}
                  x={7 + i * 60}
                  y="66"
                  width="46"
                  height="27"
                  rx="5"
                  fill={colors[i * 2]}
                  fillOpacity=".25"
                  stroke={colors[i * 2]}
                />
              ))}
            </svg>
          </div>

          <div className={card}>
            <h3 className="mb-3 text-xs font-bold text-brand-green-ink sm:text-sm">
              {en ? "Science" : "Sciences"}
            </h3>

            <svg viewBox="0 0 180 100" className="w-full" aria-hidden="true">
              <path
                d="M5 50 H175"
                stroke="hsl(var(--muted-foreground))"
                strokeDasharray="4 3"
              />
              <ellipse
                cx="90"
                cy="50"
                rx="7"
                ry="44"
                fill="#12CBE8"
                fillOpacity=".15"
                stroke="#12AFC8"
                strokeWidth="1.5"
              />
              <path d="M20 50 V25" stroke="#2475ED" strokeWidth="2.5" />
              <path d="M20 25 L16 32 H24 Z" fill="#2475ED" />
              <path
                d="M20 25 H90 L160 75 M20 25 L90 50 L160 75"
                fill="none"
                stroke="#E5A318"
                strokeWidth="1.7"
              />
              <path d="M160 50 V75" stroke="#28C98B" strokeWidth="2.5" />
              <path d="M160 75 L156 68 H164 Z" fill="#28C98B" />
              <circle cx="55" cy="50" r="2.5" fill="#8B5CF6" />
              <circle cx="125" cy="50" r="2.5" fill="#8B5CF6" />
            </svg>
          </div>

          <div className={card}>
            <h3 className="mb-3 text-xs font-bold text-brand-orange-ink sm:text-sm">
              {en ? "Timelines" : "Frises chronologiques"}
            </h3>

            <svg viewBox="0 0 180 100" className="w-full" aria-hidden="true">
              <path d="M10 50 H170" stroke="hsl(var(--border))" strokeWidth="3" />

              {[2023, 2024, 2025, 2026].map((year, i) => (
                <g key={year}>
                  <circle cx={18 + i * 48} cy="50" r="5" fill={colors[i]} />
                  <text
                    x={18 + i * 48}
                    y="35"
                    fontSize="9"
                    textAnchor="middle"
                    fill="hsl(var(--foreground))"
                  >
                    {year}
                  </text>
                  <rect
                    x={5 + i * 48}
                    y="65"
                    width="26"
                    height="5"
                    rx="2"
                    fill={colors[i]}
                    fillOpacity=".4"
                  />
                </g>
              ))}
            </svg>
          </div>

        </div>

        <div className="border-t border-border px-4 py-3 text-center text-xs text-muted-foreground">
          {en
            ? "One workspace. Endless possibilities."
            : "Un espace. Toutes vos créations."}
        </div>
      </div>
    </div>
  );
} 