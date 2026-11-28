import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouterState } from "@tanstack/react-router";
import { MessageCircle, Sparkles, X } from "lucide-react";
import { askAssistant } from "@/lib/assistant-fns";
import { cn } from "@/lib/utils";
import AssistantComposer from "./AssistantComposer";
import AssistantMessages from "./AssistantMessages";

const SUGGESTIONS = [
  "Comment créer un support interactif ?",
  "Quelles ressources pour le cycle 3 ?",
  "Comment fonctionne Velysim ?",
];

const WELCOME =
  "Bonjour ! Je suis l'assistante Velysim. Je peux vous aider à créer un support interactif, à trouver une ressource ou à vous repérer dans le site. Que souhaitez-vous faire ?";

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const inputRef = useRef(null);
  const scrollRef = useRef(null);
  const ask = useServerFn(askAssistant);
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  // dans l'éditeur, la bulle se place au-dessus du panneau des pages
  const raised = pathname.startsWith("/editor");
  const bubblePosition = raised ? "bottom-[200px] right-5 sm:bottom-[200px]" : "bottom-5 right-5 sm:bottom-6 sm:right-6";
  const panelPosition = raised ? "sm:bottom-[200px] sm:right-6" : "sm:bottom-24 sm:right-6";

  useEffect(() => {
    if (!open) return undefined;
    setMessages((prev) =>
      prev.length ? prev : [{ id: "welcome", role: "assistant", content: WELCOME }],
    );
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 120);
    const onKey = (event) => {
      if (event.key === "Escape") setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, pending, open]);

  const send = async (raw) => {
    const content = String(raw ?? input).trim();
    if (!content || pending) return;

    const withQuestion = [...messages, { id: `u${Date.now()}`, role: "user", content }];
    setMessages(withQuestion);
    setInput("");
    setError("");
    setPending(true);

    try {
      const history = withQuestion
        .filter((message) => message.id !== "welcome")
        .slice(-8)
        .map(({ role, content: text }) => ({ role, content: text }));
      const result = await ask({ data: { messages: history } });
      setMessages((prev) => [
        ...prev,
        {
          id: `a${Date.now()}`,
          role: "assistant",
          content:
            result?.answer ||
            "Je n'ai pas de réponse pour le moment. Vous pouvez écrire à l'équipe depuis la page (/contact).",
        },
      ]);
    } catch {
      setError("La réponse n'a pas pu être générée. Réessayez dans un instant.");
    } finally {
      setPending(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label="Ouvrir l'assistante Velysim"
        className={cn(
          "fixed z-40 inline-flex items-center gap-2 rounded-full bg-primary px-4 py-3 text-[12.5px] font-semibold text-primary-foreground shadow-float transition-transform hover:-translate-y-0.5",
          bubblePosition,
        )}
      >
        <MessageCircle className="h-4 w-4" />
        Assistante Velysim
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label="Assistante Velysim"
      className={cn(
        "animate-ui-pop fixed inset-0 z-40 flex flex-col overflow-hidden border-border bg-card sm:inset-auto sm:h-[560px] sm:max-h-[calc(100vh-8rem)] sm:w-[380px] sm:rounded-2xl sm:border sm:shadow-float",
        panelPosition,
      )}
    >
      <div className="flex shrink-0 items-start gap-3 border-b border-border px-4 py-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-primary/10 text-primary">
          <Sparkles className="h-4 w-4" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-foreground">Assistante Velysim</p>
          <p className="text-[11px] text-muted-foreground">Posez votre question sur Velysim</p>
        </div>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Fermer l'assistante"
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <AssistantMessages
        messages={messages}
        pending={pending}
        suggestions={SUGGESTIONS}
        onSuggestion={send}
        scrollRef={scrollRef}
      />

      {error ? (
        <p role="alert" className="shrink-0 px-4 pb-2 text-[11.5px] text-destructive">
          {error}
        </p>
      ) : null}

      <AssistantComposer value={input} onChange={setInput} onSend={() => send()} pending={pending} inputRef={inputRef} />
    </div>
  );
}