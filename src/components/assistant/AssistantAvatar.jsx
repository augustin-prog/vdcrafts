import { Sparkles, Wand2 } from "lucide-react";
import { cn } from "@/lib/utils";

const ICONS = { vizio: Sparkles, crafta: Wand2 };

export default function AssistantAvatar({ assistant, size = 20, className }) {
  const Icon = ICONS[assistant.id] || Sparkles;
  return (
    <span
      aria-hidden="true"
      className={cn("inline-flex shrink-0 items-center justify-center rounded-full text-white", assistant.avatarClass, className)}
      style={{ width: size, height: size }}
    >
      <Icon style={{ width: Math.round(size * 0.55), height: Math.round(size * 0.55) }} strokeWidth={2.4} />
    </span>
  );
}