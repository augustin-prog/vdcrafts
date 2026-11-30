import { useEffect, useState } from "react";
import { Bot, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { DEFAULT_PREFS, clearConversation, readPrefs, writePrefs } from "@/lib/assistant/preferences";

const IDENTITIES = [
  { id: "vizio", label: "Vizio par défaut" },
  { id: "crafta", label: "Crafta par défaut" },
  { id: "free", label: "Choix libre" },
];

/**
 * Préférences IA des paramètres du compte. Elles sont partagées avec la
 * fenêtre de l'assistant (même stockage, synchronisation immédiate).
 */
export default function AssistantPreferences() {
  const [prefs, setPrefs] = useState(DEFAULT_PREFS);

  useEffect(() => {
    setPrefs(readPrefs());
  }, []);

  const update = (patch) => setPrefs(writePrefs(patch));

  return (
    <section className="mt-4 rounded-xl border border-border bg-card p-5 shadow-card">
      <p className="flex items-center gap-1.5 text-[13px] font-bold text-foreground">
        <Bot className="h-4 w-4 text-brand-violet-ink" /> Préférences de l'assistant
      </p>
      <p className="mt-1 text-[11px] leading-relaxed text-muted-foreground">
        Vizio et Crafta partagent le même système IA et les mêmes capacités. Rien n'est conservé entre deux
        conversations tant que vous ne l'activez pas.
      </p>

      <div className="mt-4 flex flex-wrap gap-1.5">
        {IDENTITIES.map((item) => (
          <button
            key={item.id}
            type="button"
            aria-pressed={prefs.identity === item.id}
            onClick={() => update({ identity: item.id })}
            className={cn(
              "rounded-md px-2.5 py-1.5 text-[11.5px] font-semibold transition-colors",
              prefs.identity === item.id
                ? "bg-brand-violet/15 text-brand-violet-ink"
                : "bg-muted text-muted-foreground hover:text-foreground",
            )}
          >
            {item.label}
          </button>
        ))}
      </div>

      <div className="mt-4 space-y-2.5">
        <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
          <span className="min-w-0">
            <span className="block text-[12px] font-semibold text-foreground">Conserver l'historique</span>
            <span className="block text-[10.5px] text-muted-foreground">Les conversations restent après rechargement.</span>
          </span>
          <Switch checked={Boolean(prefs.history)} onCheckedChange={(value) => update({ history: value })} />
        </label>
        <label className="flex items-center justify-between gap-3 rounded-lg border border-border px-3 py-2">
          <span className="min-w-0">
            <span className="block text-[12px] font-semibold text-foreground">Garder en mémoire</span>
            <span className="block text-[10.5px] text-muted-foreground">La conversation précédente sert de contexte à la suivante.</span>
          </span>
          <Switch checked={Boolean(prefs.memory)} onCheckedChange={(value) => update({ memory: value })} />
        </label>
      </div>

      <button
        type="button"
        onClick={() => {
          clearConversation();
          toast.success("Historique et mémoire effacés");
        }}
        className="mt-3 flex items-center gap-1.5 rounded-lg border border-destructive/30 px-3 py-1.5 text-[11px] font-bold text-destructive transition-colors hover:bg-destructive/10"
      >
        <Trash2 className="h-3.5 w-3.5" /> Effacer l'historique et la mémoire
      </button>
    </section>
  );
}