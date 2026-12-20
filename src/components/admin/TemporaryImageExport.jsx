import { useEffect, useRef, useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { temporaryImageExportStatus, requestTemporaryImageLink } from "@/lib/temporary-image-export-fns";

// This entire component is temporary, hidden unless the server authorizes it.
export default function TemporaryImageExport({ lang }) {
  const status = useServerFn(temporaryImageExportStatus);
  const request = useServerFn(requestTemporaryImageLink);
  const [enabled, setEnabled] = useState(false);
  const [busy, setBusy] = useState(false);
  const [link, setLink] = useState("");
  const [error, setError] = useState(false);
  const timer = useRef(null);
  const alive = useRef(false);
  const L = (fr, en) => lang === "en" ? en : fr;

  useEffect(() => {
    let current = true;
    alive.current = true;
    status().then(r => { if (current) setEnabled(r?.enabled === true); }).catch(() => {});
    return () => { current = false; alive.current = false; clearTimeout(timer.current); };
  }, [status]);

  async function generate() {
    setBusy(true);
    setLink("");
    setError(false);
    clearTimeout(timer.current);
    try {
      const result = await request();
      if (!alive.current) return;
      if (typeof result?.signedUrl !== "string" || !result.signedUrl.startsWith("https://")) throw new Error("Unavailable");
      setLink(result.signedUrl);
      timer.current = setTimeout(() => setLink(""), 45000);
    } catch {
      if (alive.current) setError(true);
    } finally {
      if (alive.current) setBusy(false);
    }
  }

  if (!enabled) return null;
  return (
    <section className="rounded-xl border border-border bg-card p-4 shadow-card">
      <h2 className="text-[13px] font-bold">{L("Sauvegarde temporaire de migration", "Temporary migration backup")}</h2>
      <p className="mt-1 text-[11.5px] text-muted-foreground">
        {L("Un seul fichier privé. Générez un lien de 60 secondes, ouvrez-le et enregistrez l’original. Ne partagez pas le lien.", "One private file. Generate a 60-second link, open it and save the original. Do not share the link.")}
      </p>
      <button type="button" disabled={busy} onClick={generate} className="mt-3 rounded-md border border-border px-3 py-2 text-[12px] font-semibold disabled:opacity-50">
        {busy ? L("En cours…", "Working…") : L("Générer le lien temporaire", "Generate temporary link")}
      </button>
      {link && <a className="ml-3 text-[12px] font-semibold underline" href={link} target="_blank" rel="noopener noreferrer" referrerPolicy="no-referrer">{L("Ouvrir l’image originale", "Open original image")}</a>}
      {error && <p role="alert" className="mt-2 text-[11.5px] text-destructive">{L("Téléchargement indisponible. Aucun fichier n’a été modifié.", "Download unavailable. No file has been changed.")}</p>}
    </section>
  );
}
