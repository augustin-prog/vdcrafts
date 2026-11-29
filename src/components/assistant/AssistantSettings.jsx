import { Check } from "lucide-react";
import { ASSISTANT_LIST } from "@/lib/assistant/identities";
import { cn } from "@/lib/utils";
import AssistantLogo from "./AssistantLogo";

export default function AssistantSettings({ value, onSelect }) {
  return (
    <div
      role="menu"
      aria-label="Choisir l'assistant"
      className="animate-ui-pop absolute right-2 top-[calc(100%+6px)] z-20 w-[252px] rounded-xl border border-border bg-popover p-1.5 shadow-pop"
    >
      <p className="px-2 py-1 text-[10px] font-bold uppercase tracking-[0.12em] text-muted-foreground">
        Assistant
      </p>
      {ASSISTANT_LIST.map((assistant) => {
        const active = assistant.id === value;
        return (
          <button
            key={assistant.id}
            type="button"
            role="menuitemradio"
            aria-checked={active}
            onClick={() => onSelect(assistant.id)}
            className={cn(
              "flex w-full items-center gap-2.5 rounded-lg px-2 py-2 text-left transition-colors",
              active ? "bg-accent" : "hover:bg-accent",
            )}
          >
            <AssistantLogo assistant={assistant} size={28} />
            <span className="min-w-0 flex-1">
              <span className="block text-[12.5px] font-semibold text-foreground">{assistant.name}</span>
              <span className="block text-[10.5px] text-muted-foreground">{assistant.genderLabel}</span>
            </span>
            {active ? <Check className="h-3.5 w-3.5 shrink-0 text-brand-violet-ink" strokeWidth={3} /> : null}
          </button>
        );
      })}
      <p className="px-2 pb-1 pt-1.5 text-[10px] leading-relaxed text-muted-foreground">
        Mêmes connaissances, mêmes capacités. Le choix est mémorisé.
      </p>
    </div>
  );
}