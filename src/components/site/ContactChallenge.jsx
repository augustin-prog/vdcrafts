import { useEffect, useRef, useState } from "react";
import { getContactChallenge } from "@/lib/server-fns";

let scriptPromise;
function loadTurnstile() {
  if (window.turnstile) return Promise.resolve(window.turnstile);
  if (!scriptPromise) {
    scriptPromise = new Promise((resolve, reject) => {
      const script = document.createElement("script");
      script.src = "https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit";
      script.async = true;
      script.defer = true;
      script.onload = () => window.turnstile ? resolve(window.turnstile) : reject(new Error("Turnstile unavailable"));
      script.onerror = () => { script.remove(); reject(new Error("Turnstile unavailable")); };
      document.head.appendChild(script);
    }).catch(error => { scriptPromise = undefined; throw error; });
  }
  return scriptPromise;
}

export default function ContactChallenge({ onToken }) {
  const container = useRef(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [attempt, setAttempt] = useState(0);
  useEffect(() => {
    let alive = true;
    let api, widget;
    onToken("");
    setError("");
    setLoading(true);
    (async () => {
      try {
        const { siteKey } = await getContactChallenge();
        if (!siteKey) throw new Error("Configuration manquante");
        api = await loadTurnstile();
        if (!alive || !container.current) return;
        widget = api.render(container.current, {
          sitekey: siteKey,
          action: "contact",
          theme: "auto",
          size: "flexible",
          language: "auto",
          callback: token => { if (alive) { setError(""); onToken(token); } },
          "expired-callback": () => { if (alive) onToken(""); },
          "error-callback": () => { if (alive) { onToken(""); setError("Vérification indisponible. Réessayez."); } },
        });
        setLoading(false);
      } catch {
        if (alive) { setLoading(false); setError("La vérification anti-robot est indisponible."); }
      }
    })();
    return () => {
      alive = false;
      if (api && widget != null) api.remove(widget);
    };
  }, [onToken, attempt]);
  return (
    <div className="mt-4 min-w-0">
      {loading && <p className="text-xs text-muted-foreground" role="status">Chargement de la vérification anti-robot…</p>}
      <div ref={container} />
      {error && <div className="text-xs text-muted-foreground" role="status">{error} <button type="button" className="underline" onClick={() => setAttempt(v => v + 1)}>Réessayer</button></div>}
    </div>
  );
}
