import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useRouterState } from "@tanstack/react-router";
import { Settings, X } from "lucide-react";
import { askAssistant } from "@/lib/assistant-fns";
import { cn } from "@/lib/utils";
import {
  ASSISTANT_STORAGE_KEY,
  DEFAULT_ASSISTANT,
  resolveAssistant,
} from "@/lib/assistant/identities";
import AssistantComposer from "./AssistantComposer";
import AssistantLogo from "./AssistantLogo";
import AssistantMessages from "./AssistantMessages";
import AssistantSettings from "./AssistantSettings";

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assistantId, setAssistantId] = useState(DEFAULT_ASSISTANT);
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
  const assistant = resolveAssistant(assistantId);

  // Choix de l'assistant mémorisé : lu après le montage pour rester identique au rendu serveur.
  useEffect(() => {
    try {
      const stored = window.localStorage.getItem(ASSISTANT_STORAGE_KEY);
      if (stored) setAssistantId(stored);
    } catch {
      /* stockage indisponible : on garde l'assistant par défaut */
    }
  }, []);

  useEffect(() => {
    if (!open) return undefined;
    setMessages((prev) =>
      prev.length ? prev : [{ id: "welcome", role: "assistant", content: assistant.welcome }],
    );
    const focusTimer = setTimeout(() => inputRef.current?.focus(), 120);
    const onKey = (event) => {
      if (event.key !== "Escape") return;
      if (settingsOpen) {
        setSettingsOpen(false);
        return;
      }
      setOpen(false);
    };
    window.addEventListener("keydown", onKey);
    return () => {
      clearTimeout(focusTimer);
      window.removeEventListener("keydown", onKey);
    };
  }, [open, settingsOpen, assistant.welcome]);

  useEffect(() => {
    const el = scrollRef.current;
    if (el) el.scrollTop = el.scrollHeight;
  }, [messages, pending, open]);

  // Changement immédiat : l'historique de conversation est conservé tel quel.
  const switchAssistant = (id) => {
    const next = resolveAssistant(id);
    setSettingsOpen(false);
    if (next.id === assistant.id) return;
    setAssistantId(next.id);
    setError("");
    setMessages((prev) => {
      if (!prev.length) return [{ id: `welcome-${next.id}`, role: "assistant", content: next.welcome }];
      const started = prev.some((message) => message.role === "user");
      if (started) return prev;
      const [first, ...rest] = prev;
      if (first.role !== "assistant") return prev;
      return [{ id: `welcome-${next.id}`, role: "assistant", content: next.welcome }, ...rest];
    });
    try {
      window.localStorage.setItem(ASSISTANT_STORAGE_KEY, next.id);
    } catch {
      /* stockage indisponible : le choix vaut pour la session en cours */
    }
  };

  const send = async (raw) => {
    const content = String(raw ?? input).trim();
    if (!content || pending) return;

    const withQuestion = [...messages, { id: `u${Date.now()}`, role: "user", content }];
    setMessages(withQuestion);
    setInput("");
    setError("");
    setSettingsOpen(false);
    setPending(true);

    try {
      const history = withQuestion
        .filter((message) => message.role === "user" || message.id.startsWith("a"))
        .slice(-8)
        .map(({ role, content: text }) => ({ role, content: text }));
      const result = await ask({ data: { messages: history, assistant: assistant.id } });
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
        aria-label={assistant.openLabel}
        className={cn(
          "fixed z-40 inline-flex items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-4 text-[12.5px] font-semibold text-foreground shadow-float transition-transform hover:-translate-y-0.5",
          bubblePosition,
        )}
      >
        <AssistantLogo assistant={assistant} size={28} />
        {assistant.name}
      </button>
    );
  }

  return (
    <div
      role="dialog"
      aria-label={assistant.dialogLabel}
      className={cn(
        "animate-ui-pop fixed inset-0 z-40 flex flex-col overflow-hidden border-border bg-card sm:inset-auto sm:h-[560px] sm:max-h-[calc(100vh-8rem)] sm:w-[380px] sm:rounded-2xl sm:border sm:shadow-float",
        panelPosition,
      )}
    >
      {settingsOpen ? (
        <div className="absolute inset-0 z-10" onClick={() => setSettingsOpen(false)} />
      ) : null}

      <div className="relative z-20 flex shrink-0 items-start gap-3 border-b border-border px-4 py-3">
        <AssistantLogo assistant={assistant} size={36} />
        <div className="min-w-0 flex-1">
          <p className="text-[13px] font-bold text-foreground">{assistant.name}</p>
          <p className="text-[11px] text-muted-foreground">{assistant.tagline}</p>
        </div>
        <button
          type="button"
          onClick={() => setSettingsOpen((value) => !value)}
          aria-label="Paramètres de l'assistant"
          aria-expanded={settingsOpen}
          className={cn(
            "rounded-md p-1.5 transition-colors hover:bg-muted hover:text-foreground",
            settingsOpen ? "bg-muted text-foreground" : "text-muted-foreground",
          )}
        >
          <Settings className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={() => setOpen(false)}
          aria-label="Fermer l'assistant"
          className="rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
        >
          <X className="h-4 w-4" />
        </button>

        {settingsOpen ? (
          <AssistantSettings value={assistant.id} onSelect={switchAssistant} />
        ) : null}
      </div>

      <AssistantMessages
        assistant={assistant}
        messages={messages}
        pending={pending}
        suggestions={assistant.suggestions}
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