import { useState } from "react";
import { Search, X } from "lucide-react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { createElement } from "@/lib/editor/model";
import { SCIENCE_CATEGORIES, searchScienceSymbols } from "@/lib/editor/scienceSymbols";
import { cn } from "@/lib/utils";

/** Bibliothèque de symboles scientifiques, insérables sans appel d'IA. */
export default function InsertSymbolsSection({ onInsert }) {
  const { lang } = useLang();
  const L = (fr, en) => (lang === "en" ? en : fr);
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState("all");
  const results = searchScienceSymbols(query, category);

  return (
    <section className="mt-3">
      <p className="px-1 pb-1.5 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        {L("Symboles scientifiques", "Science symbols")}
      </p>
      <div className="flex items-center gap-1.5 rounded-md border border-border px-2">
        <Search className="h-3.5 w-3.5 shrink-0 text-muted-foreground" />
        <input
          value={query}
          onChange={(event) => setQuery(event.target.value)}
          placeholder={L("Rechercher un symbole", "Search a symbol")}
          aria-label={L("Rechercher un symbole", "Search a symbol")}
          className="h-7 min-w-0 flex-1 bg-transparent text-[11.5px] outline-none"
        />
        {query ? (
          <button type="button" onClick={() => setQuery("")} aria-label={L("Effacer", "Clear")} className="text-muted-foreground">
            <X className="h-3 w-3" />
          </button>
        ) : null}
      </div>
      <div className="mt-1.5 flex flex-wrap gap-1">
        {[{ id: "all", label: L("Tout", "All") }, ...SCIENCE_CATEGORIES].map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => setCategory(item.id)}
            aria-pressed={category === item.id}
            className={cn(
              "rounded-full border px-2 py-0.5 text-[9.5px] font-semibold transition-colors",
              category === item.id
                ? "border-brand-cyan/40 bg-brand-cyan/12 text-brand-cyan-ink"
                : "border-border text-muted-foreground hover:bg-muted",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>
      <div className="mt-1.5 grid grid-cols-2 gap-1">
        {results.map((symbol) => (
          <button
            key={symbol.id}
            type="button"
            onClick={() => onInsert([createElement("science", { symbol: symbol.id, name: symbol.label, w: 140, h: 140 })])}
            title={symbol.label}
            className="rounded-md border border-border bg-card px-1.5 py-1.5 text-left text-[10px] font-medium leading-tight text-foreground/80 transition-colors hover:border-primary/35 hover:bg-accent"
          >
            {symbol.label}
          </button>
        ))}
      </div>
      {!results.length ? (
        <p className="px-1 py-2 text-[11px] text-muted-foreground">{L("Aucun symbole ne correspond.", "No matching symbol.")}</p>
      ) : null}
    </section>
  );
}