import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { Link, useRouterState } from "@tanstack/react-router";
import { Settings, X } from "lucide-react";
import { askAssistant } from "@/lib/assistant-fns";
import { useAuth } from "@/lib/AuthContext";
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
import { DEFAULT_PREFS, MESSAGES_KEY, MEMORY_KEY, PREFS_EVENT, readPrefs } from "@/lib/assistant/preferences";
import { findFaqAnswer, pageKeyFromPath, suggestForPage } from "@/lib/faqMatch";
import { useLang } from "@/lib/i18n/LanguageContext";

const BUBBLE_POS_KEY = "vdcraft-assistant-pos";

export default function AssistantWidget() {
  const [open, setOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);
  const [assistantId, setAssistantId] = useState(DEFAULT_ASSISTANT);
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);
  const memoryRef = useRef([]);
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState("");
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(null);
  // Position mémorisée de la bulle (déplaçable à la souris et au toucher).
  const [bubblePos, setBubblePos] = useState(null);
  const dragRef = useRef(null);
  const draggedRef = useRef(false);
  const inputRef = useRef(null);
  const scrollRef = useRef(null);
  const ask = useServerFn(askAssistant);
  const { isAuthenticated, isLoadingAuth } = useAuth();
  const { t, lang } = useLang();
  const pathname = useRouterState({ select: (state) => state.location.pathname });
  const pageKey = pageKeyFromPath(pathname);
  const suggestions = suggestForPage(pageKey, lang, 3);
  // dans l'éditeur, la bulle se place au-dessus du panneau des pages
  const raised = pathname.startsWith("/editor");
  const bubblePosition = raised ? "bottom-[200px] right-5 sm:bottom-[200px]" : "bottom-5 right-5 sm:bottom-6 sm:right-6";
  const panelPosition = raised ? "sm:bottom-[200px] sm:right-6" : "sm:bottom-24 sm:right-6";
  const assistant = resolveAssistant(assistantId);
  const welcome = t("assistant.welcome", { name: assistant.name });

  // Position de la bulle : lue après le montage (le serveur ne la connaît pas).
  useEffect(() => {
    const clampToScreen = (x, y, size) => ({
      x: Math.min(Math.max(8, x), Math.max(8, window.innerWidth - size.w - 8)),
      y: Math.min(Math.max(8, y), Math.max(8, window.innerHeight - size.h - 8)),
    });
    try {
      const stored = window.localStorage.getItem(BUBBLE_POS_KEY);
      if (stored) {
        const parsed = JSON.parse(stored);
        if (Number.isFinite(parsed?.x) && Number.isFinite(parsed?.y)) {
          setBubblePos(clampToScreen(parsed.x, parsed.y, { w: 120, h: 44 }));
        }
      }
    } catch {
      /* stockage indisponible : position par défaut */
    }
    const onResize = () => {
      setBubblePos((current) => (current ? clampToScreen(current.x, current.y, { w: 120, h: 44 }) : current));
    };
    window.addEventListener("resize", onResize);
    return () => window.removeEventListener("resize", onResize);
  }, []);

  const startBubbleDrag = (event) => {
    if (event.pointerType === "mouse" && event.button !== 0) return;
    const rect = event.currentTarget.getBoundingClientRect();
    dragRef.current = {
      dx: event.clientX - rect.left,
      dy: event.clientY - rect.top,
      w: rect.width,
      h: rect.height,
      startX: event.clientX,
      startY: event.clientY,
      moved: false,
    };
    event.currentTarget.setPointerCapture?.(event.pointerId);
  };

  const moveBubble = (event) => {
    const drag = dragRef.current;
    if (!drag) return;
    if (Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY) > 4) drag.moved = true;
    if (!drag.moved) return;
    const maxX = Math.max(8, window.innerWidth - drag.w - 8);
    const maxY = Math.max(8, window.innerHeight - drag.h - 8);
    setBubblePos({
      x: Math.min(Math.max(8, event.clientX - drag.dx), maxX),
      y: Math.min(Math.max(8, event.clientY - drag.dy), maxY),
    });
  };

  const endBubbleDrag = () => {
    const drag = dragRef.current;
    dragRef.current = null;
    if (!drag?.moved) return;
    draggedRef.current = true;
    setBubblePos((current) => {
      if (current) {
        try {
          window.localStorage.setItem(BUBBLE_POS_KEY, JSON.stringify(current));
        } catch {
          /* stockage indisponible : la position vaut pour la session */
        }
      }
      return current;
    });
    setTimeout(() => {
      draggedRef.current = false;
    }, 300);
  };

  // Préférences et conversation : lues après le montage pour rester identiques au rendu serveur.
  useEffect(() => {
    const sync = () => {
      const next = readPrefs();
      setPrefs(next);
      let identity = next.identity;
      if (identity === "free") {
        try {
          identity = window.localStorage.getItem(ASSISTANT_STORAGE_KEY) || DEFAULT_ASSISTANT;
        } catch {
          identity = DEFAULT_ASSISTANT;
        }
      }
      setAssistantId(resolveAssistant(identity).id);
      try {
        const saved = window.localStorage.getItem(MESSAGES_KEY);
        setMessages(next.history && saved ? JSON.parse(saved) : []);
        const memory = window.localStorage.getItem(MEMORY_KEY);
        memoryRef.current = next.memory && memory ? JSON.parse(memory) : [];
      } catch {
        /* stockage indisponible : conversation en cours seulement */
      }
    };
    sync();
    window.addEventListener(PREFS_EVENT, sync);
    return () => window.removeEventListener(PREFS_EVENT, sync);
  }, []);

  // Historique conservé uniquement si la préférence est activée.
  useEffect(() => {
    if (!prefs.history) return;
    try {
      window.localStorage.setItem(MESSAGES_KEY, JSON.stringify(messages.slice(-20)));
    } catch {
      /* stockage indisponible */
    }
  }, [messages, prefs.history]);

  // Mémoire : la dernière conversation nourrit la suivante, si elle est activée.
  useEffect(() => {
    if (open || !prefs.memory) return;
    try {
      if (messages.some((message) => message.role === "user")) {
        window.localStorage.setItem(MEMORY_KEY, JSON.stringify(messages.slice(-6)));
      }
    } catch {
      /* stockage indisponible */
    }
  }, [open, messages, prefs.memory]);

  useEffect(() => {
    if (!open) return undefined;
    setMessages((prev) =>
      prev.length ? prev : [{ id: "welcome", role: "assistant", content: welcome }],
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
  }, [open, settingsOpen, welcome]);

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
    // Sans la préférence d'historique, la conversation ne suit pas le changement.
    const nextWelcome = t("assistant.welcome", { name: next.name });
    if (!prefs.history) {
      setMessages([{ id: `welcome-${next.id}`, role: "assistant", content: nextWelcome }]);
    } else {
      setMessages((prev) => {
        if (!prev.length) return [{ id: `welcome-${next.id}`, role: "assistant", content: nextWelcome }];
        const started = prev.some((message) => message.role === "user");
        if (started) return prev;
        const [first, ...rest] = prev;
        if (first.role !== "assistant") return prev;
        return [{ id: `welcome-${next.id}`, role: "assistant", content: nextWelcome }, ...rest];
      });
    }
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
    setBlocked(null);
    setSettingsOpen(false);

    // 1. Réponse enregistrée : correspondance locale, sans IA ni crédit.
    const recorded = findFaqAnswer(content, lang);
    if (recorded) {
      setMessages((prev) => [
        ...prev,
        { id: `a${Date.now()}`, role: "assistant", content: recorded.a[lang] || recorded.a.fr, faq: true },
      ]);
      return;
    }

    // La FAQ est disponible à tous ; seul un compte connecté peut appeler l'IA.
    if (!isAuthenticated) {
      if (isLoadingAuth) {
        setError(lang === "en" ? "Your session is still loading. Please try again." : "Votre session est en cours de chargement. Réessayez.");
        return;
      }
      setMessages((prev) => [
        ...prev,
        { id: `a${Date.now()}`, role: "assistant", content: lang === "en"
          ? "AI-generated answers are reserved for registered accounts. The FAQ and recorded answers remain available without an account."
          : "Les réponses générées par l'IA sont réservées aux comptes inscrits. La FAQ et les réponses enregistrées restent disponibles sans compte." },
      ]);
      setBlocked("guest");
      return;
    }
    // 2. Aucune réponse enregistrée pertinente : appel à l'IA, si disponible.
    setPending(true);
    try {
      const base = messages.some((message) => message.role === "user")
        ? withQuestion
        : [...memoryRef.current, ...withQuestion];
      const history = base
        .filter((message) => message.role === "user" || message.id.startsWith("a"))
        .slice(-8)
        .map(({ role, content: text }) => ({ role, content: text }));
      const result = await ask({ data: { messages: history, assistant: assistant.id, lang } });
      setMessages((prev) => [
        ...prev,
        {
          id: `a${Date.now()}`,
          role: "assistant",
          content: result?.answer || t("assistant.fallback"),
        },
      ]);
      setBlocked(result?.blocked || null);
    } catch {
      setError(t("assistant.error"));
    } finally {
      setPending(false);
    }
  };

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => {
          if (draggedRef.current) return;
          setOpen(true);
        }}
        onPointerDown={startBubbleDrag}
        onPointerMove={moveBubble}
        onPointerUp={endBubbleDrag}
        onPointerCancel={endBubbleDrag}
        aria-label={`${assistant.openLabel} (déplaçable)`}
        title="Déplacer la bulle en la faisant glisser"
        style={bubblePos ? { left: bubblePos.x, top: bubblePos.y } : undefined}
        className={cn(
          "fixed z-40 inline-flex touch-none select-none items-center gap-2 rounded-full border border-border bg-card py-1.5 pl-1.5 pr-4 text-[12.5px] font-semibold text-foreground shadow-float transition-transform hover:-translate-y-0.5",
          bubblePos ? "cursor-grab" : `${bubblePosition} cursor-grab`,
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
        suggestions={suggestions}
        suggestionsLabel={t("assistant.suggestions")}
        recordedLabel={t("assistant.recorded")}
        onSuggestion={send}
        scrollRef={scrollRef}
      />

      {error ? (
        <p role="alert" className="shrink-0 px-4 pb-2 text-[11.5px] text-destructive">
          {error}
        </p>
      ) : null}

      {blocked ? (
        <div className="shrink-0 px-4 pb-2">
          <Link
            to={blocked === "guest" ? "/register" : "/tarifs"}
            onClick={() => setOpen(false)}
            className="inline-flex items-center gap-1 rounded-md border border-border px-2 py-1 text-[11px] font-semibold text-foreground hover:bg-accent"
          >
            {blocked === "guest"
              ? lang === "en"
                ? "Create a free account"
                : "Créer un compte gratuit"
              : lang === "en"
                ? "See the plans"
                : "Voir les offres"}
          </Link>
        </div>
      ) : null}

      <AssistantComposer
        value={input}
        onChange={setInput}
        onSend={() => send()}
        pending={pending}
        inputRef={inputRef}
        placeholder={t("assistant.placeholder")}
        hint={t("assistant.enter")}
      />
    </div>
  );
}