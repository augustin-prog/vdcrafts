import { Send } from "lucide-react";

export default function AssistantComposer({
  value,
  onChange,
  onSend,
  pending,
  inputRef,
  placeholder = "Écrivez votre question…",
  hint = "Entrée pour envoyer · Maj+Entrée pour un retour à la ligne",
}) {
  const submit = () => {
    if (!pending) onSend();
  };

  return (
    <form
      className="shrink-0 border-t border-border p-3"
      onSubmit={(event) => {
        event.preventDefault();
        submit();
      }}
    >
      <div className="flex items-end gap-2">
        <textarea
          ref={inputRef}
          rows={1}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter" && !event.shiftKey) {
              event.preventDefault();
              submit();
            }
          }}
          placeholder={placeholder}
          aria-label="Votre question"
          className="max-h-24 min-h-[38px] flex-1 resize-none rounded-xl border border-border bg-background px-3 py-2 text-[13px] text-foreground outline-none transition-colors placeholder:text-muted-foreground focus:border-brand-violet"
        />
        <button
          type="submit"
          disabled={pending || !value.trim()}
          aria-label="Envoyer la question"
          className="inline-flex h-[38px] w-[38px] shrink-0 items-center justify-center rounded-xl bg-brand-violet text-white transition-opacity hover:opacity-90 disabled:cursor-not-allowed disabled:opacity-40 dark:text-navy"
        >
          <Send className="h-4 w-4" />
        </button>
      </div>
      <p className="mt-1.5 text-[10px] text-muted-foreground">{hint}</p>
    </form>
  );
}