import { ASSISTANT_LIST } from "@/lib/assistant/identities";
import { cn } from "@/lib/utils";
import AssistantAvatar from "./AssistantAvatar";

export default function AssistantSwitcher({ value, onChange }) {
  return (
    <div
      role="group"
      aria-label="Choisir un assistant"
      className="flex items-center gap-0.5 rounded-lg border border-border bg-muted/60 p-0.5"
    >
      {ASSISTANT_LIST.map((assistant) => {
        const active = assistant.id === value;
        return (
          <button
            key={assistant.id}
            type="button"
            onClick={() => onChange(assistant.id)}
            aria-pressed={active}
            title={`Passer à ${assistant.name}`}
            className={cn(
              "inline-flex flex-1 items-center justify-center gap-1.5 rounded-md px-2 py-1 text-[11px] font-semibold transition-colors",
              active ? "bg-card text-foreground shadow-sm" : "text-muted-foreground hover:text-foreground",
            )}
          >
            <AssistantAvatar assistant={assistant} size={15} />
            {assistant.name}
          </button>
        );
      })}
    </div>
  );
}