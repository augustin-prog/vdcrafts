import { Layers, MousePointerClick, Play, Sparkles } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";

/**
 * Aperçu animé de l'éditeur : un plan de travail abstrait avec carte, barres,
 * texte et calques. Purement décoratif (aria-hidden), sans interaction.
 */
export default function HeroVisual() {
  const { lang } = useLang();

  return (
    <div aria-hidden="true" className="relative select-none">
      <div className="absolute -inset-6 -z-10 rounded-[2rem] bg-gradient-to-br from-brand-cyan/12 via-brand-violet/10 to-brand-pink/10 blur-2xl" />
      <div className="overflow-hidden rounded-xl border border-border bg-card shadow-float">
        <div className="flex items-center gap-1.5 border-b border-border bg-muted/40 px-3 py-2">
          <span className="h-2 w-2 rounded-full bg-destructive/60" />
          <span className="h-2 w-2 rounded-full bg-warning/70" />
          <span className="h-2 w-2 rounded-full bg-success/60" />
          <span className="ml-2 flex items-center gap-1 rounded bg-card px-1.5 py-0.5 text-[9px] font-semibold text-muted-foreground">
            <Layers className="h-2.5 w-2.5" /> {lang === "en" ? "Page 1 · 3 layers" : "Page 1 · 3 calques"}
          </span>
          <span className="ml-auto flex items-center gap-1 rounded bg-brand-violet/12 px-1.5 py-0.5 text-[9px] font-bold text-brand-violet-ink">
            <Play className="h-2.5 w-2.5" /> {lang === "en" ? "Present" : "Présenter"}
          </span>
        </div>

        <div className="relative aspect-[4/3] w-full overflow-hidden bg-workspace surface-grid">
          <svg viewBox="0 0 400 300" className="absolute inset-0 h-full w-full">
            {/* Carte abstraite */}
            <g>
              <path
                d="M52 96 C 74 70, 118 62, 150 76 C 178 88, 196 78, 214 92 C 236 108, 226 132, 204 142 C 180 153, 150 148, 126 156 C 100 165, 66 158, 54 136 C 47 122, 44 108, 52 96 Z"
                fill="hsl(var(--brand-green) / 0.20)"
                stroke="hsl(var(--brand-green-ink) / 0.75)"
                strokeWidth="1.4"
              />
              <path
                d="M232 84 C 258 68, 302 72, 324 90 C 344 106, 340 128, 318 138 C 296 148, 264 142, 246 128 C 232 117, 224 96, 232 84 Z"
                fill="hsl(var(--brand-cyan) / 0.18)"
                stroke="hsl(var(--brand-cyan-ink) / 0.7)"
                strokeWidth="1.4"
              />
              <path
                d="M96 182 C 124 170, 168 176, 188 194 C 206 210, 194 232, 166 240 C 138 248, 100 240, 88 222 C 80 210, 84 190, 96 182 Z"
                fill="hsl(var(--brand-yellow) / 0.22)"
                stroke="hsl(var(--brand-yellow-ink) / 0.6)"
                strokeWidth="1.4"
              />
              {/* Flux animé */}
              <path
                className="hero-dash"
                d="M140 140 C 190 120, 230 150, 286 132"
                fill="none"
                stroke="hsl(var(--brand-violet))"
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeDasharray="6 7"
              />
              <circle cx="290" cy="131" r="3.4" fill="hsl(var(--brand-violet))" />
              <circle cx="140" cy="140" r="3.4" fill="hsl(var(--brand-pink))" />
            </g>

            {/* Barres */}
            <g transform="translate(46 236)">
              {[26, 40, 54, 34].map((height, index) => (
                <rect
                  key={height + index}
                  className="hero-bar"
                  style={{ animationDelay: `${index * 130}ms` }}
                  x={index * 20}
                  y={-height}
                  width="11"
                  height={height}
                  rx="2"
                  fill="hsl(var(--brand-blue) / 0.75)"
                />
              ))}
              <line x1="0" y1="0" x2="74" y2="0" stroke="hsl(var(--border))" strokeWidth="1.4" />
            </g>

            {/* Bloc de texte */}
            <g transform="translate(250 196)">
              <rect width="112" height="54" rx="6" fill="hsl(var(--card))" stroke="hsl(var(--border))" />
              <rect x="9" y="10" width="72" height="5" rx="2.5" fill="hsl(var(--foreground) / 0.55)" />
              <rect x="9" y="21" width="90" height="4" rx="2" fill="hsl(var(--muted-foreground) / 0.35)" />
              <rect x="9" y="30" width="64" height="4" rx="2" fill="hsl(var(--muted-foreground) / 0.35)" />
              <rect x="9" y="40" width="42" height="7" rx="3.5" fill="hsl(var(--brand-cyan) / 0.35)" />
            </g>

            {/* Points d'interaction */}
            <g className="animate-float-slow">
              <circle cx="330" cy="66" r="6" fill="hsl(var(--brand-pink) / 0.9)" />
              <circle cx="330" cy="66" r="12" fill="none" stroke="hsl(var(--brand-pink) / 0.35)" strokeWidth="1.4" />
            </g>
            <g className="animate-float-slower">
              <rect x="196" y="44" width="26" height="16" rx="4" fill="hsl(var(--brand-orange) / 0.9)" />
              <rect x="202" y="50" width="14" height="4" rx="2" fill="white" opacity="0.85" />
            </g>
          </svg>

          <span className="absolute left-3 top-3 inline-flex items-center gap-1 rounded-full border border-border bg-card/95 px-2 py-0.5 text-[9.5px] font-semibold text-foreground shadow-sm">
            <MousePointerClick className="h-2.5 w-2.5 text-brand-cyan-ink" />
            {lang === "en" ? "Clickable" : "Cliquable"}
          </span>
          <span className="absolute bottom-3 right-3 inline-flex items-center gap-1 rounded-full bg-foreground/75 px-2 py-0.5 text-[9.5px] font-semibold text-background backdrop-blur">
            <Sparkles className="h-2.5 w-2.5" /> {lang === "en" ? "Animated" : "Animé"}
          </span>
        </div>
      </div>
    </div>
  );
}