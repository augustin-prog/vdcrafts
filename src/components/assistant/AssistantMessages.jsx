import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils";
import AssistantText from "./AssistantText";

export default function AssistantMessages({
  assistant,
  messages,
  pending,
  suggestions,
  onSuggestion,
  scrollRef,
  suggestionsLabel,
  recordedLabel,
}) {
  return (
    <div ref={scrollRef} className="min-h-0 flex-1 space-y-3 overflow-y-auto px-4 py-4" aria-live="polite">
      {messages.map((message) => (
        <div key={message.id} className={cn("flex", message.role === "user" ? "justify-end" : "justify-start")}>
          <div
            className={cn(
              "max-w-[86%] rounded-2xl px-3.5 py-2.5",
              message.role === "user"
                ? "rounded-br-md bg-primary text-primary-foreground"
                : "rounded-bl-md border border-border bg-muted/60 text-foreground",
            )}
          >
            {message.role === "user" ? (
              <p className="whitespace-pre-wrap text-[13px] leading-relaxed">{message.content}</p>
            ) : (
              <>
                <AssistantText text={message.content} />
                {message.faq && recordedLabel ? (
                  <p className="mt-1.5 text-[9.5px] font-semibold uppercase tracking-wide text-muted-foreground">
                    {recordedLabel}
                  </p>
                ) : null}
              </>
            )}
          </div>
        </div>
      ))}

      {messages.length <= 1 && !pending ? (
        <div className="space-y-1.5 pt-1">
          {suggestionsLabel ? (
            <p className="text-[9.5px] font-bold uppercase tracking-wider text-muted-foreground">{suggestionsLabel}</p>
          ) : null}
          {suggestions.map((suggestion) => (
            <button
              key={suggestion}
              type="button"
              onClick={() => onSuggestion(suggestion)}
              className="block w-full rounded-lg border border-border bg-card px-3 py-2 text-left text-[12.5px] text-foreground transition-colors hover:border-brand-violet/40 hover:bg-accent"
            >
              {suggestion}
            </button>
          ))}
        </div>
      ) : null}

      {pending ? (
        <div className="flex justify-start">
          <div className="flex items-center gap-2 rounded-2xl rounded-bl-md border border-border bg-muted/60 px-3.5 py-2.5 text-[12px] text-muted-foreground">
            <Loader2 className="h-3.5 w-3.5 animate-spin" />
            {assistant.thinking}
          </div>
        </div>
      ) : null}
    </div>
  );
}