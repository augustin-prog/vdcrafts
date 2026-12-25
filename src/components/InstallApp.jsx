import { useEffect, useState } from "react";
import { ArrowRight, SquarePlus, Copy, Download, EllipsisVertical, Share, X } from "lucide-react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { device, read, snooze } from "@/lib/install-app";

const app = "VDCrafts";

export default function InstallApp({ lang, variant = "row" }) {
  const en = lang === "en";
  const tip = variant === "tip";
  const promo = variant === "promo";
  const compact = variant === "icon";
  const [platform, setPlatform] = useState(null);
  const [guide, setGuide] = useState(false);
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    const media = window.matchMedia("(display-mode: standalone), (display-mode: minimal-ui), (display-mode: window-controls-overlay)");
    function update() {
      const installed = media.matches || navigator.standalone || window.pwaAdded || document.referrer.startsWith("android-app://");
      if (installed || window.top !== window.self || (tip && read("later") > Date.now())) {
        setPlatform(null);
        return;
      }
      if (promo) {
        const eligible = read("saved") > 0;
        if (read("later") > Date.now() || !eligible) {
          setPlatform(null);
          return;
        }
      }
      setPlatform(device(navigator));
    }
    update();
    media.addEventListener?.("change", update);
    window.addEventListener("install-later", update);
    window.addEventListener("appinstalled", update);
    return () => {
      media.removeEventListener?.("change", update);
      window.removeEventListener("install-later", update);
      window.removeEventListener("appinstalled", update);
    };
  }, [promo, tip]);

  if (!platform) return null;
  const ios = platform === "ios";
  const mobile = ios || platform === "android";
  if (tip && !mobile) return null;
  const label = mobile ? (en ? "Add to Home Screen" : "Ajouter à l’écran d’accueil") : (en ? "Install " : "Installer ") + app;
  const site = window.location.origin + "/";

  async function install() {
    const prompt = window.pwaPrompt;
    if (prompt) {
      window.pwaPrompt = null;
      try {
        await prompt.prompt();
        const choice = await prompt.userChoice;
        if (choice?.outcome === "accepted") {
          window.pwaAdded = true;
          window.dispatchEvent(new Event("install-later"));
        } else snooze();
        return;
      } catch { /* Fall back to the browser menu if the event expired. */ }
    }
    setCopied(false);
    setGuide(true);
  }

  const steps = ios ? (en ? [
    "Open this site in Safari or Chrome, then tap Share. In Safari, Share may be under …",
    "Choose Add to Home Screen. If it’s missing, check Edit Actions.",
    "Turn on Open as Web App if offered, then tap Add."
  ] : [
    "Ouvre ce site dans Safari ou Chrome et touche Partager. Dans Safari, ce bouton peut se trouver dans le menu …",
    "Choisis « Sur l’écran d’accueil ». Si l’option manque, vérifie « Modifier les actions ».",
    "Active « Ouvrir comme app web » si proposé, puis touche « Ajouter »."
  ]) : platform === "android" ? (en ? [
    "Open this site in Chrome and tap the ⋮ menu.",
    "Choose Add to Home screen or Install app, then confirm."
  ] : [
    "Ouvre ce site dans Chrome, puis touche le menu ⋮.",
    "Choisis « Ajouter à l’écran d’accueil » ou « Installer l’application », puis confirme."
  ]) : platform === "safari" ? (en ? [
    "In Safari, open File and choose Add to Dock.",
    "Confirm with Add. If unavailable, try Chrome or Edge."
  ] : [
    "Dans Safari, ouvre Fichier puis choisis « Ajouter au Dock ».",
    "Confirme avec « Ajouter ». Si cette option manque, essaie Chrome ou Edge."
  ]) : (en ? [
    "Open this site in Chrome or Edge. Look for the install icon in the address bar.",
    "You can also open the browser menu and look for Install page as app or Apps."
  ] : [
    "Ouvre ce site dans Chrome ou Edge. Cherche l’icône d’installation dans la barre d’adresse.",
    "Tu peux aussi ouvrir le menu du navigateur et chercher « Installer la page en tant qu’application » ou « Applications »."
  ]);

  const action = (
    <button type="button" onClick={install} title={label} aria-label={label}
      className={compact ? "inline-flex h-10 w-10 shrink-0 items-center justify-center rounded-full hover:bg-current/10" :
        promo ? "inline-flex min-h-11 items-center gap-2 text-left text-base font-bold underline underline-offset-4" :
        "flex min-h-11 w-full items-center gap-3 rounded-xl border border-border bg-card px-3 py-2 text-left text-sm font-semibold text-card-foreground hover:bg-muted"}>
      <Download size={compact ? 20 : 17} className="shrink-0" aria-hidden="true" />
      {!compact && label}
    </button>
  );
  return (
    <>
      {tip ? (
        <aside data-home-tip="" className="mx-auto w-full max-w-[30rem] px-3 pt-3 sm:px-5">
          <div className="relative overflow-hidden rounded-[20px] bg-gradient-to-br from-[#2243b5] to-[#5425a8] text-white shadow-md">
            <button type="button" onClick={install}
              className="block w-full rounded-[20px] p-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:-outline-offset-4">
              <span className="flex items-start gap-2.5 pr-6">
                <img src="/app-icon-180.png" alt="" width="50" height="50"
                  className="mt-1 h-[50px] w-[50px] shrink-0 rounded-[13px] shadow-md ring-1 ring-black/10 max-[360px]:h-11 max-[360px]:w-11" />
                <span className="min-w-0">
                  <span className="block text-[1.3125rem] font-extrabold leading-tight tracking-tight text-balance">
                    {en ? "Your projects in one tap" : "Tes projets en un geste"}
                  </span>
                  <span className="mt-1 block text-[1.0625rem] font-medium leading-[1.3] text-pretty">
                    {en ? "Open " + app + " like an app." : "Ouvre " + app + " comme une appli."}
                  </span>
                </span>
              </span>
              <span className="mt-3 flex min-h-12 items-center justify-center gap-2 rounded-xl bg-white text-[#243592] px-2 py-2 text-center text-[1.0625rem] font-bold leading-tight shadow-sm">
                <SquarePlus aria-hidden="true" size={22} className="shrink-0" />
                {label}
                <ArrowRight aria-hidden="true" size={19} className="hidden shrink-0 min-[390px]:block" />
              </span>
            </button>
            <button type="button" onClick={snooze} aria-label={en ? "Dismiss tip" : "Masquer l’astuce"}
              className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/10">
              <X size={18} aria-hidden="true" />
            </button>
          </div>
        </aside>
      ) : promo ? (
        <aside className="my-4 flex items-start gap-3 rounded-2xl border border-border bg-card p-3 text-card-foreground">
          <img alt="" src="/app-icon-48.png" width="40" height="40" className="rounded-xl" />
          <div className="min-w-0 flex-1">
            <p className="text-base leading-snug">{en ? "Get back to your projects in one click." : "Retrouve tes projets en un clic."}</p>
            {action}
          </div>
          <button type="button" onClick={snooze} aria-label={en ? "Maybe later" : "Plus tard"} className="rounded-full p-2 hover:bg-muted"><X size={18} /></button>
        </aside>
      ) : action}
      <Dialog open={guide} onOpenChange={open => { setGuide(open); if (!open) snooze(); }}>
        <DialogContent className="max-h-[85dvh] w-[calc(100%-2rem)] max-w-sm overflow-y-auto rounded-2xl">
          <DialogHeader>
            <img src="/app-icon-48.png" alt="" width="44" height="44" className="mb-1 rounded-xl" />
            <DialogTitle className="text-xl font-bold leading-tight">{label}</DialogTitle>
            <DialogDescription className="text-base leading-snug">{mobile ? (en ? "No app store needed." : ios ? "Pas besoin de passer par l’App Store." : "Pas besoin de passer par Google Play.") : (en ? "Open " + app + " in one click." : "Accède à " + app + " en un clic.")}</DialogDescription>
          </DialogHeader>
          <ol className="space-y-3 text-[1.0625rem] leading-snug">
            {steps.map((step, index) => (
              <li key={step} className="flex items-start gap-3">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-muted font-semibold">
                  {index === 0 && mobile ? (ios ? <Share size={16} /> : <EllipsisVertical size={17} />) : index + 1}
                </span>
                <span>{step}</span>
              </li>
            ))}
          </ol>
          {mobile && <p className="text-base leading-snug text-muted-foreground">{en ? "In the Google app or another in-app browser? Copy the address and open it in " : "Depuis l’appli Google ou un navigateur intégré, copie l’adresse et ouvre-la dans "}{ios ? "Safari." : "Chrome."}</p>}
          <button type="button" className="flex items-center justify-between gap-2 break-all rounded-xl bg-muted p-3 text-left text-base" onClick={async () => {
            try { await navigator.clipboard.writeText(site); setCopied(true); }
            catch { window.prompt(en ? "Copy this address" : "Copie cette adresse", site); }
          }}>
            <span>{site}</span><span aria-live="polite">{copied ? (en ? "Copied" : "Copié") : <Copy size={17} aria-label={en ? "Copy" : "Copier"} />}</span>
          </button>
        </DialogContent>
      </Dialog>
    </>
  );
}
