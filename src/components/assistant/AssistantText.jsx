import { Link } from "@tanstack/react-router";

// Seuls les chemins internes connus deviennent des liens cliquables.
const INTERNAL = /^\/(?:demo|guide|a-propos|contact|register|login|dashboard|profile)$/;

export default function AssistantText({ text }) {
  const parts = String(text || "").split(/(\/[a-z0-9-]+(?:\/[a-z0-9-]+)?)/gi);
  return (
    <p className="whitespace-pre-wrap text-[13px] leading-relaxed">
      {parts.map((part, index) =>
        INTERNAL.test(part) ? (
          <Link
            key={index}
            to={part}
            className="font-semibold text-primary underline decoration-primary/40 underline-offset-2 transition-colors hover:decoration-primary"
          >
            {part}
          </Link>
        ) : (
          <span key={index}>{part}</span>
        ),
      )}
    </p>
  );
}