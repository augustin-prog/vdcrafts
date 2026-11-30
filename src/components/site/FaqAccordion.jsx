import { ChevronDown } from "lucide-react";
import { FAQ_CATEGORIES } from "@/lib/faq";
import { useLang } from "@/lib/i18n/LanguageContext";
import { cn } from "@/lib/utils";

function categoryLabel(id, lang) {
  const found = FAQ_CATEGORIES.find((item) => item.id === id);
  return found ? found.label[lang] || found.label.fr : "";
}

/** Liste de questions dépliables, alimentée par la base préenregistrée. */
export default function FaqAccordion({ items, limit, showCategory = false, className }) {
  const { lang } = useLang();
  const list = limit ? items.slice(0, limit) : items;

  return (
    <div className={cn("divide-y divide-border overflow-hidden rounded-xl border border-border bg-card", className)}>
      {list.map((item) => (
        <details key={item.id} className="group px-4 py-3">
          <summary className="flex cursor-pointer list-none items-start gap-3">
            <span className="flex-1 text-[13px] font-semibold leading-snug text-foreground">
              {item.q[lang] || item.q.fr}
              {showCategory ? (
                <span className="ml-2 align-middle text-[10px] font-medium uppercase tracking-wide text-muted-foreground">
                  {categoryLabel(item.category, lang)}
                </span>
              ) : null}
            </span>
            <ChevronDown className="mt-0.5 h-4 w-4 shrink-0 text-muted-foreground transition-transform group-open:rotate-180" />
          </summary>
          <p className="mt-2 text-[12.5px] leading-relaxed text-muted-foreground">{item.a[lang] || item.a.fr}</p>
        </details>
      ))}
    </div>
  );
}