import { useState } from "react";
import { ArrowRight, RotateCcw, MousePointerClick, X } from "lucide-react";

const cities = [
  { id: "a", x: 150, y: 150, name: "Port industriel", text: "Zone industrialo-portuaire reliée à l'arrière-pays par un axe autoroutier." },
  { id: "b", x: 300, y: 116, name: "Métropole régionale", text: "Concentration des services : la ville commande son territoire." },
  { id: "c", x: 430, y: 196, name: "Littoral touristique", text: "Espace attractif : le flux saisonnier transforme le front de mer." },
];

const STEPS = ["Fond de carte", "Territoires coloriés", "Flux et légende"];

export default function InteractiveDemo() {
  const [step, setStep] = useState(1);
  const [selected, setSelected] = useState(null);

  const city = cities.find((c) => c.id === selected);

  return (
    <div className="overflow-hidden rounded-xl border border-border bg-card shadow-card">
      <div className="flex items-center gap-2 border-b border-border px-3 py-2">
        <span className="flex items-center gap-1.5 text-[11px] font-semibold text-foreground">
          <MousePointerClick className="h-3.5 w-3.5 text-brand-cyan-ink" /> Exemple interactif
        </span>
        <span className="ml-auto text-[10px] text-muted-foreground">Étape {step + 1}/3</span>
        <button
          type="button"
          onClick={() => setStep((s) => (s + 1) % 3)}
          className="inline-flex items-center gap-1 rounded-md bg-primary px-2 py-1 text-[10px] font-bold text-primary-foreground transition-colors hover:bg-primary/90"
        >
          Étape suivante <ArrowRight className="h-3 w-3" />
        </button>
        <button
          type="button"
          onClick={() => {
            setStep(0);
            setSelected(null);
          }}
          title="Réinitialiser"
          className="rounded-md p-1 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <RotateCcw className="h-3.5 w-3.5" />
        </button>
      </div>

      <div className="relative">
        <svg viewBox="0 0 560 300" className="block h-auto w-full">
          <defs>
            <marker id="idArrow" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="5" markerHeight="5" orient="auto">
              <path d="M0 0 L10 5 L0 10 z" fill="#2475ED" />
            </marker>
          </defs>
          <rect width="560" height="300" fill="#eef4fa" />
          <path d="M40 110c30-34 84-44 130-28 34 12 56 4 84-10 34-16 78-8 100 16 18 20 10 46-14 60-26 15-52 10-76 22-28 12-48 34-84 34-40 0-68-18-92-40-20-18-62-34-48-54z" fill="#dbe6f2" stroke="#9DB2C9" />
          <path d="M300 250c26-16 62-14 82 4 16 14 10 32-12 38-24 7-56 4-74-8-18-12-12-24 4-34z" fill="#dbe6f2" stroke="#9DB2C9" />

          {step >= 1 ? (
            <>
              <path
                d="M40 110c30-34 84-44 130-28 34 12 56 4 84-10 34-16 78-8 100 16 18 20 10 46-14 60-26 15-52 10-76 22-28 12-48 34-84 34-40 0-68-18-92-40-20-18-62-34-48-54z"
                fill="#2475ED"
                fillOpacity="0.14"
                stroke="#2475ED"
                strokeWidth="1.4"
              />
              <path d="M300 250c26-16 62-14 82 4 16 14 10 32-12 38-24 7-56 4-74-8-18-12-12-24 4-34z" fill="#14B8A6" fillOpacity="0.18" stroke="#14B8A6" />
            </>
          ) : null}

          {step >= 2 ? (
            <g>
              <path d="M150 150 C 210 100, 250 130, 300 116" fill="none" stroke="#2475ED" strokeWidth="2" markerEnd="url(#idArrow)" />
              <path d="M300 116 C 360 150, 390 180, 430 196" fill="none" stroke="#2475ED" strokeWidth="1.6" strokeDasharray="5 4" markerEnd="url(#idArrow)" />
            </g>
          ) : null}

          {cities.map((c) => (
            <g key={c.id} onClick={() => setSelected(c.id)} style={{ cursor: "pointer" }}>
              <circle cx={c.x} cy={c.y} r={c.id === selected ? 8 : 5.5} fill={c.id === selected ? "#2475ED" : "#0F172A"} />
              <circle cx={c.x} cy={c.y} r={12} fill="transparent" />
              {c.id === selected ? (
                <circle cx={c.x} cy={c.y} r="13" fill="none" stroke="#2475ED" strokeOpacity="0.35" strokeWidth="1.5" />
              ) : null}
            </g>
          ))}
        </svg>

        {city ? (
          <div className="animate-ui-pop absolute bottom-3 left-3 right-3 max-w-[280px] rounded-lg border border-border bg-card p-2.5 shadow-pop">
            <div className="flex items-start justify-between gap-2">
              <p className="text-[11px] font-bold text-foreground">{city.name}</p>
              <button
                type="button"
                onClick={() => setSelected(null)}
                className="rounded p-0.5 text-muted-foreground hover:bg-muted"
                aria-label="Fermer la fiche"
              >
                <X className="h-3 w-3" />
              </button>
            </div>
            <p className="mt-1 text-[10px] leading-relaxed text-muted-foreground">{city.text}</p>
          </div>
        ) : (
          <p className="pointer-events-none absolute bottom-3 left-3 rounded-md bg-card/90 px-2 py-1 text-[10px] font-medium text-muted-foreground shadow-sm">
            Cliquez sur un point pour ouvrir sa fiche
          </p>
        )}
      </div>

      <div className="flex flex-wrap items-center gap-1.5 border-t border-border px-3 py-2">
        {STEPS.map((label, i) => (
          <button
            key={label}
            type="button"
            onClick={() => setStep(i)}
            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold transition-colors ${
              step === i ? "bg-brand text-brand-foreground" : "bg-muted text-muted-foreground hover:text-foreground"
            }`}
          >
            {label}
          </button>
        ))}
      </div>
    </div>
  );
}