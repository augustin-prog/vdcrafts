import { useMemo, useRef, useState } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import {
  ArrowLeft, ArrowRight, Check, ChevronDown, Download, Eye, ImagePlus,
  LayoutDashboard, LockKeyhole, Palette, RefreshCw, ScanSearch, Sparkles,
  Upload, WandSparkles, X,
} from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/_authed/visual-harmony")({
  head: () => ({ meta: [{ title: "Visual Harmony — VDCrafts" }] }),
  component: VisualHarmonyPage,
});

const DEFAULT_SWATCHES = ["#2475ED", "#12CBE8", "#28C98B", "#FACC35", "#8B5CF6", "#FB923C", "#EC65B4"];
const clamp = (n, min, max) => Math.min(max, Math.max(min, n));
const hexToRgb = (hex) => {
  const value = hex.replace("#", "");
  const full = value.length === 3 ? value.split("").map((c) => c + c).join("") : value;
  const number = Number.parseInt(full, 16);
  return [(number >> 16) & 255, (number >> 8) & 255, number & 255];
};
const rgbToHex = ([r, g, b]) => "#" + [r, g, b].map((v) => clamp(Math.round(v), 0, 255).toString(16).padStart(2, "0")).join("").toUpperCase();
const rgbToHsl = ([r, g, b]) => {
  r /= 255; g /= 255; b /= 255;
  const max = Math.max(r, g, b), min = Math.min(r, g, b), d = max - min;
  let h = 0, s = 0, l = (max + min) / 2;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    if (max === r) h = ((g - b) / d) % 6;
    else if (max === g) h = (b - r) / d + 2;
    else h = (r - g) / d + 4;
    h *= 60; if (h < 0) h += 360;
  }
  return [h, s, l];
};
const hslToHex = (h, s, l) => {
  const c = (1 - Math.abs(2 * l - 1)) * s;
  const x = c * (1 - Math.abs((h / 60) % 2 - 1));
  const m = l - c / 2;
  const rgb = h < 60 ? [c,x,0] : h < 120 ? [x,c,0] : h < 180 ? [0,c,x] : h < 240 ? [0,x,c] : h < 300 ? [x,0,c] : [c,0,x];
  return rgbToHex(rgb.map(v => (v + m) * 255));
};
const luminance = (hex) => {
  const channels = hexToRgb(hex).map(v => { const c = v / 255; return c <= .04045 ? c / 12.92 : ((c + .055) / 1.055) ** 2.4; });
  return .2126 * channels[0] + .7152 * channels[1] + .0722 * channels[2];
};
const contrast = (a, b) => {
  const x = luminance(a), y = luminance(b);
  return (Math.max(x, y) + .05) / (Math.min(x, y) + .05);
};
const downloadTextFile = (content, filename, type) => {
  const blob = new Blob([content], { type });
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  anchor.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
};

function extractPalette(image) {
  const canvas = document.createElement("canvas");
  const width = 96, height = Math.max(1, Math.round(image.naturalHeight * width / image.naturalWidth));
  canvas.width = width; canvas.height = height;
  const context = canvas.getContext("2d", { willReadFrequently: true });
  context.drawImage(image, 0, 0, width, height);
  const pixels = context.getImageData(0, 0, width, height).data;
  const buckets = new Map();
  for (let i = 0; i < pixels.length; i += 16) {
    if (pixels[i + 3] < 180) continue;
    const r = Math.round(pixels[i] / 32) * 32;
    const g = Math.round(pixels[i + 1] / 32) * 32;
    const b = Math.round(pixels[i + 2] / 32) * 32;
    const key = rgbToHex([r, g, b]);
    buckets.set(key, (buckets.get(key) || 0) + 1);
  }
  return [...buckets.entries()].sort((a,b) => b[1] - a[1]).slice(0, 6).map(([color]) => color);
}

function HarmonyCard({ title, description, icon: Icon, children }) {
  return (
    <section className="rounded-2xl border border-border bg-card p-4 shadow-sm sm:p-5">
      <div className="flex items-start gap-3">
        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary"><Icon className="h-4 w-4" /></span>
        <div className="min-w-0 flex-1">
          <h2 className="text-sm font-bold text-foreground">{title}</h2>
          <p className="mt-1 text-xs leading-relaxed text-muted-foreground">{description}</p>
        </div>
      </div>
      <div className="mt-4">{children}</div>
    </section>
  );
}

function VisualHarmonyPage() {
  const { user } = Route.useRouteContext();
  const isAdmin = user?.role === "admin";
  const fileRef = useRef(null);
  const imageRef = useRef(null);
  const [activeTab, setActiveTab] = useState("studio");
  const [imageUrl, setImageUrl] = useState("");
  const [fileName, setFileName] = useState("");
  const [palette, setPalette] = useState([]);
  const [selectedColor, setSelectedColor] = useState("");
  const [scheme, setScheme] = useState("analogous");
  const [adjustments, setAdjustments] = useState({ brightness: 100, contrast: 100, saturation: 108 });
  const [siteReport, setSiteReport] = useState(null);
  const [scanning, setScanning] = useState(false);

  const suggestedPalette = useMemo(() => {
    const source = (selectedColor && palette.includes(selectedColor) ? selectedColor : palette[0]) || DEFAULT_SWATCHES[0];
    const [h, s, l] = rgbToHsl(hexToRgb(source));
    const sat = clamp(s || .55, .38, .82);
    const light = clamp(l || .48, .34, .68);
    const offsets = scheme === "complementary" ? [0, 180, 30, 210, -30] :
      scheme === "monochrome" ? [0, 0, 0, 0, 0] :
      scheme === "triadic" ? [0, 120, 240, 40, 200] : [-35, -18, 0, 18, 35];
    return offsets.map((offset, index) => hslToHex((h + offset + 360) % 360, scheme === "monochrome" ? sat : sat * (index === 4 ? .78 : 1), scheme === "monochrome" ? clamp(light + (index - 2) * .13, .2, .82) : clamp(light + (index % 2 ? .10 : -.06), .28, .76)));
  }, [palette, scheme, selectedColor]);

  const onFile = (file) => {
    if (!file) return;
    if (!["image/png", "image/jpeg", "image/webp"].includes(file.type)) {
      toast.error("Format non pris en charge", { description: "Importez une image PNG, JPG ou WEBP." });
      return;
    }
    if (file.size > 12 * 1024 * 1024) {
      toast.error("Image trop volumineuse", { description: "La taille maximale est de 12 Mo." });
      return;
    }
    if (imageUrl) URL.revokeObjectURL(imageUrl);
    const url = URL.createObjectURL(file);
    setImageUrl(url);
    setFileName(file.name);
    setPalette([]);
    setSelectedColor("");
    setAdjustments({ brightness: 100, contrast: 100, saturation: 108 });
  };

  const analyzeImage = () => {
    const image = imageRef.current;
    if (!image?.complete || !image.naturalWidth) {
      toast.error("Image pas encore prête");
      return;
    }
    try {
      setPalette(extractPalette(image));
      toast.success("Analyse de la palette terminée");
    } catch {
      toast.error("Analyse impossible", { description: "Le navigateur n'a pas pu lire cette image." });
    }
  };

  const exportImage = () => {
    const image = imageRef.current;
    if (!image?.naturalWidth) return;
    const canvas = document.createElement("canvas");
    canvas.width = image.naturalWidth;
    canvas.height = image.naturalHeight;
    const context = canvas.getContext("2d");
    context.filter = `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)`;
    context.drawImage(image, 0, 0);
    canvas.toBlob((blob) => {
      if (!blob) { toast.error("Export impossible"); return; }
      const url = URL.createObjectURL(blob);
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `visual-harmony-${Date.now()}.png`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success("Image harmonisée exportée en PNG");
    }, "image/png");
  };

  const scanSite = () => {
    setScanning(true);
    window.setTimeout(() => {
      const nodes = [...document.querySelectorAll("body *")].slice(0, 1800);
      const colors = new Map(), fonts = new Map(), radii = new Map();
      for (const node of nodes) {
        const style = window.getComputedStyle(node);
        if (style.display === "none" || style.visibility === "hidden") continue;
        for (const value of [style.color, style.backgroundColor, style.borderTopColor]) {
          if (value && value !== "rgba(0, 0, 0, 0)" && value !== "transparent") colors.set(value, (colors.get(value) || 0) + 1);
        }
        if (style.fontFamily) fonts.set(style.fontFamily.split(",")[0].replaceAll('"', "").trim(), (fonts.get(style.fontFamily.split(",")[0].replaceAll('"', "").trim()) || 0) + 1);
        if (style.borderRadius && style.borderRadius !== "0px") radii.set(style.borderRadius, (radii.get(style.borderRadius) || 0) + 1);
      }
      const topColors = [...colors.entries()].sort((a,b) => b[1]-a[1]).slice(0, 12);
      const topFonts = [...fonts.entries()].sort((a,b) => b[1]-a[1]).slice(0, 6);
      const topRadii = [...radii.entries()].sort((a,b) => b[1]-a[1]).slice(0, 6);
      setSiteReport({ scanned: nodes.length, colors: topColors, fonts: topFonts, radii: topRadii, createdAt: new Date().toLocaleTimeString("fr-FR") });
      setScanning(false);
      toast.success("Diagnostic visuel de cette page terminé");
    }, 20);
  };

  const resetAdjustments = () => setAdjustments({ brightness: 100, contrast: 100, saturation: 108 });

  return (
    <div className="min-h-screen bg-background">
      <header className="border-b border-border bg-card/90">
        <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 sm:px-6">
          <Link to="/dashboard" className="inline-flex h-9 w-9 items-center justify-center rounded-xl border border-border text-muted-foreground hover:bg-muted" aria-label="Retour au tableau de bord"><ArrowLeft className="h-4 w-4" /></Link>
          <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-gradient-to-br from-primary to-violet-500 text-white"><Sparkles className="h-5 w-5" /></div>
          <div className="min-w-0 flex-1">
            <p className="text-sm font-extrabold tracking-tight text-foreground">VISUAL HARMONY</p>
            <p className="text-[11px] text-muted-foreground">Design intelligence · VDCrafts</p>
          </div>
          <span className="hidden rounded-full border border-emerald-500/25 bg-emerald-500/10 px-2.5 py-1 text-[10px] font-semibold text-emerald-700 sm:inline-flex">Studio prêt</span>
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-7 sm:px-6 sm:py-9">
        <div className="max-w-3xl">
          <p className="text-[10px] font-bold uppercase tracking-[.2em] text-primary">L'atelier de cohérence visuelle</p>
          <h1 className="mt-2 text-3xl font-black tracking-tight text-foreground sm:text-4xl">Chaque détail trouve sa place.</h1>
          <p className="mt-3 text-sm leading-relaxed text-muted-foreground">Analysez l'apparence d'une page VDCrafts et harmonisez vos créations graphiques dans un espace de travail simple et maîtrisé.</p>
        </div>

        <div className="mt-7 flex flex-wrap gap-2 border-b border-border pb-3">
          <button type="button" onClick={() => setActiveTab("studio")} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${activeTab === "studio" ? "bg-primary text-primary-foreground shadow-sm" : "border border-border bg-card text-muted-foreground hover:text-foreground"}`}><Palette className="h-4 w-4" /> Harmony Studio</button>
          <button type="button" onClick={() => setActiveTab("site")} className={`inline-flex items-center gap-2 rounded-xl px-4 py-2.5 text-xs font-bold transition ${activeTab === "site" ? "bg-primary text-primary-foreground shadow-sm" : "border border-border bg-card text-muted-foreground hover:text-foreground"}`}><ScanSearch className="h-4 w-4" /> Harmony Site {isAdmin ? null : <LockKeyhole className="h-3.5 w-3.5" />}</button>
        </div>

        {activeTab === "studio" ? (
          <div className="mt-6 grid gap-5 xl:grid-cols-[minmax(0,1.15fr)_minmax(340px,.85fr)]">
            <div className="space-y-5">
              <HarmonyCard title="Importez votre création" description="PNG, JPG ou WEBP · 12 Mo maximum. L'analyse est effectuée localement dans votre navigateur." icon={ImagePlus}>
                <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="sr-only" onChange={(event) => onFile(event.target.files?.[0])} />
                {imageUrl ? (
                  <div className="overflow-hidden rounded-xl border border-border bg-muted/40">
                    <div className="flex items-center justify-between gap-2 border-b border-border px-3 py-2">
                      <span className="min-w-0 truncate text-xs font-semibold text-foreground">{fileName}</span>
                      <button type="button" onClick={() => { URL.revokeObjectURL(imageUrl); setImageUrl(""); setFileName(""); setPalette([]); }} className="rounded-md p-1.5 text-muted-foreground hover:bg-background" aria-label="Retirer l'image"><X className="h-4 w-4" /></button>
                    </div>
                    <div className="flex min-h-64 items-center justify-center p-3">
                      <img ref={imageRef} src={imageUrl} alt="Création importée" onLoad={analyzeImage} className="max-h-[460px] max-w-full rounded-lg object-contain" />
                    </div>
                  </div>
                ) : (
                  <button type="button" onClick={() => fileRef.current?.click()} className="flex min-h-64 w-full flex-col items-center justify-center rounded-xl border-2 border-dashed border-border bg-muted/20 px-5 text-center transition hover:border-primary/50 hover:bg-primary/5">
                    <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-primary/10 text-primary"><Upload className="h-5 w-5" /></span>
                    <span className="mt-3 text-sm font-bold text-foreground">Déposer une image ou parcourir</span>
                    <span className="mt-1 text-xs text-muted-foreground">PNG · JPG · WEBP</span>
                  </button>
                )}
                {imageUrl ? <button type="button" onClick={analyzeImage} className="mt-3 inline-flex h-9 items-center gap-2 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-muted"><ScanSearch className="h-4 w-4" /> Relancer l'analyse</button> : null}
              </HarmonyCard>

              <HarmonyCard title="Aperçu harmonisé" description="Comparez l'image originale avec les réglages de luminosité, contraste et saturation." icon={Eye}>
                {imageUrl ? (
                  <>
                    <div className="grid gap-3 sm:grid-cols-2">
                      <div className="min-w-0"><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-muted-foreground">Original</p><div className="flex min-h-40 items-center justify-center rounded-xl border border-border bg-muted/40 p-2"><img src={imageUrl} alt="Aperçu original" className="max-h-64 max-w-full object-contain" /></div></div>
                      <div className="min-w-0"><p className="mb-2 text-[10px] font-bold uppercase tracking-wider text-primary">Aperçu ajusté</p><div className="flex min-h-40 items-center justify-center rounded-xl border border-primary/30 bg-muted/40 p-2"><img src={imageUrl} alt="Aperçu ajusté" className="max-h-64 max-w-full object-contain" style={{ filter: `brightness(${adjustments.brightness}%) contrast(${adjustments.contrast}%) saturate(${adjustments.saturation}%)` }} /></div></div>
                    </div>
                    <div className="mt-4 space-y-4">
                      {[["Luminosité","brightness",50,150],["Contraste","contrast",50,160],["Saturation","saturation",0,180]].map(([label,key,min,max]) => <label key={key} className="block"><span className="mb-1.5 flex justify-between text-xs font-semibold text-foreground"><span>{label}</span><span className="tabular-nums text-muted-foreground">{adjustments[key]} %</span></span><input type="range" min={min} max={max} value={adjustments[key]} onChange={(event) => setAdjustments((old) => ({ ...old, [key]: Number(event.target.value) }))} className="w-full accent-primary" /></label>)}
                    </div>
                    <div className="mt-4 flex flex-wrap gap-2"><button type="button" onClick={resetAdjustments} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-muted"><RefreshCw className="h-3.5 w-3.5" /> Réinitialiser</button><button type="button" onClick={exportImage} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground hover:bg-primary/90"><Download className="h-3.5 w-3.5" /> Exporter PNG</button></div>
                  </>
                ) : <p className="rounded-xl bg-muted/40 p-6 text-center text-xs text-muted-foreground">Importez une image pour afficher la comparaison et les réglages.</p>}
              </HarmonyCard>
            </div>

            <div className="space-y-5">
              <HarmonyCard title="Palette détectée" description="Extraction des couleurs dominantes de votre image, sans envoyer le fichier à un service externe." icon={Palette}>
                {palette.length ? <div className="grid grid-cols-3 gap-2">{palette.map((color) => <button key={color} type="button" onClick={() => setSelectedColor(color)} className={`overflow-hidden rounded-xl border text-left transition ${(selectedColor || palette[0]) === color ? "border-primary ring-2 ring-primary/20" : "border-border"}`} title={`Utiliser ${color} comme couleur de base`}><span className="block h-12" style={{ backgroundColor: color }} /><span className="block px-2 py-1.5 text-[10px] font-bold text-foreground">{color}</span></button>)}</div> : <p className="rounded-xl bg-muted/40 p-4 text-xs text-muted-foreground">{imageUrl ? "Analyse de la palette en cours…" : "La palette apparaîtra après l'importation d'une image."}</p>}
                <div className="mt-4 flex flex-wrap gap-2">{["analogous","complementary","triadic","monochrome"].map((item) => <button key={item} type="button" onClick={() => setScheme(item)} className={`rounded-lg px-2.5 py-1.5 text-[10px] font-bold capitalize ${scheme === item ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground hover:text-foreground"}`}>{item === "analogous" ? "Analogique" : item === "complementary" ? "Complémentaire" : item === "triadic" ? "Triadique" : "Monochromatique"}</button>)}</div>
                <div className="mt-3 grid grid-cols-5 gap-1.5">{suggestedPalette.map((color,index) => <button key={index} type="button" onClick={() => navigator.clipboard?.writeText(color).then(() => toast.success(`${color} copié`)).catch(() => toast.error("Copie indisponible"))} title={`Copier ${color}`} className="group overflow-hidden rounded-lg border border-border"><span className="block h-12" style={{ backgroundColor: color }} /><span className="block truncate px-1 py-1 text-[9px] font-semibold text-muted-foreground">{color}</span></button>)}</div>
                <div className="mt-3 flex flex-wrap gap-2">
                  <button type="button" disabled={!palette.length} onClick={() => downloadTextFile(`:root {\\n${suggestedPalette.map((color, index) => `  --harmony-${index + 1}: ${color};`).join("\\n")}\\n}\\n`, "visual-harmony-palette.css", "text/css")} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"><Download className="h-3.5 w-3.5" /> Exporter CSS</button>
                  <button type="button" disabled={!palette.length} onClick={() => downloadTextFile(JSON.stringify({ source: selectedColor || palette[0], scheme, colors: suggestedPalette }, null, 2), "visual-harmony-palette.json", "application/json")} className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-border px-3 text-xs font-semibold hover:bg-muted disabled:cursor-not-allowed disabled:opacity-40"><Download className="h-3.5 w-3.5" /> Exporter JSON</button>
                </div>
              </HarmonyCard>

              <HarmonyCard title="Contraste & lisibilité" description="Vérifiez le contraste entre une couleur de texte et un fond selon le ratio WCAG." icon={Check}>
                <ContrastChecker />
              </HarmonyCard>

              <div className="rounded-2xl border border-primary/20 bg-primary/5 p-4">
                <div className="flex items-center gap-2 text-primary"><WandSparkles className="h-4 w-4" /><p className="text-xs font-bold">Conseil Visual Harmony</p></div>
                <p className="mt-2 text-xs leading-relaxed text-muted-foreground">Une palette courte, deux typographies au maximum et des espacements réguliers suffisent souvent à rendre une composition plus cohérente.</p>
              </div>
            </div>
          </div>
        ) : (
          <div className="mt-6 space-y-5">
            {!isAdmin ? (
              <div className="mx-auto max-w-xl rounded-2xl border border-border bg-card p-7 text-center shadow-sm">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-muted text-muted-foreground"><LockKeyhole className="h-5 w-5" /></span>
                <h2 className="mt-4 text-base font-bold text-foreground">Harmony Site est réservé à l'équipe</h2>
                <p className="mt-2 text-sm leading-relaxed text-muted-foreground">Le diagnostic du site et les réglages de l'identité visuelle sont réservés aux administrateurs VDCrafts. Vous pouvez utiliser Harmony Studio librement.</p>
                <button type="button" onClick={() => setActiveTab("studio")} className="mt-4 inline-flex h-9 items-center gap-2 rounded-lg bg-primary px-3.5 text-xs font-bold text-primary-foreground">Ouvrir Harmony Studio <ArrowRight className="h-3.5 w-3.5" /></button>
              </div>
            ) : (
              <>
                <div className="flex flex-wrap items-end justify-between gap-3"><div><h2 className="text-lg font-extrabold text-foreground">Diagnostic de la page actuelle</h2><p className="mt-1 max-w-2xl text-xs leading-relaxed text-muted-foreground">Lecture seule : Visual Harmony inspecte les styles calculés de cette page et relève les couleurs, polices et rayons les plus fréquents. Aucune modification n'est appliquée.</p></div><button type="button" onClick={scanSite} disabled={scanning} className="inline-flex h-10 items-center gap-2 rounded-xl bg-primary px-4 text-xs font-bold text-primary-foreground disabled:opacity-60"><ScanSearch className="h-4 w-4" />{scanning ? "Analyse…" : "Analyser cette page"}</button></div>
                {siteReport ? (
                  <>
                    <div className="grid gap-3 sm:grid-cols-3"><Metric label="Éléments inspectés" value={siteReport.scanned} /><Metric label="Couleurs relevées" value={siteReport.colors.length} /><Metric label="Familles de polices" value={siteReport.fonts.length} /></div>
                    <div className="grid gap-5 lg:grid-cols-2">
                      <HarmonyCard title="Couleurs les plus utilisées" description={`Analyse effectuée à ${siteReport.createdAt}. Les valeurs transparentes sont ignorées.`} icon={Palette}><div className="space-y-2">{siteReport.colors.map(([color,count]) => <div key={color} className="flex items-center gap-2"><span className="h-7 w-7 rounded-lg border border-border" style={{ background: color }} /><span className="min-w-0 flex-1 truncate text-[11px] font-medium text-foreground">{color}</span><span className="text-[10px] tabular-nums text-muted-foreground">{count}×</span></div>)}</div></HarmonyCard>
                      <div className="space-y-5"><HarmonyCard title="Typographies détectées" description="Familles de polices les plus fréquentes dans les éléments visibles." icon={LayoutDashboard}><div className="space-y-3">{siteReport.fonts.map(([font,count]) => <div key={font} className="flex items-center justify-between gap-3"><span className="truncate text-sm text-foreground" style={{fontFamily:font}}>{font}</span><span className="text-[10px] text-muted-foreground">{count}×</span></div>)}</div></HarmonyCard><HarmonyCard title="Rayons de bordure" description="Valeurs de border-radius les plus présentes." icon={ChevronDown}><div className="flex flex-wrap gap-2">{siteReport.radii.map(([radius,count]) => <span key={radius} className="rounded-lg border border-border bg-muted/40 px-3 py-2 text-xs text-foreground">{radius} <span className="text-muted-foreground">· {count}×</span></span>)}</div></HarmonyCard></div>
                    </div>
                    <p className="text-[11px] leading-relaxed text-muted-foreground">Ce diagnostic porte uniquement sur la page Visual Harmony ouverte au moment du scan, pas sur l'ensemble du site. Il ne modifie aucun design token ni fichier de production.</p>
                  </>
                ) : <div className="rounded-2xl border border-dashed border-border bg-card px-6 py-14 text-center"><ScanSearch className="mx-auto h-8 w-8 text-muted-foreground" /><p className="mt-3 text-sm font-bold text-foreground">Prêt à examiner les styles</p><p className="mt-1 text-xs text-muted-foreground">Lancez l'analyse pour obtenir un premier inventaire visuel.</p></div>}
              </>
            )}
          </div>
        )}
      </main>
    </div>
  );
}

function Metric({ label, value }) {
  return <div className="rounded-xl border border-border bg-card p-4"><p className="text-2xl font-black tabular-nums text-foreground">{value}</p><p className="mt-1 text-[11px] text-muted-foreground">{label}</p></div>;
}

function ContrastChecker() {
  const [foreground, setForeground] = useState("#17243C");
  const [background, setBackground] = useState("#FFFFFF");
  const ratio = contrast(foreground, background);
  const rating = ratio >= 7 ? "AAA" : ratio >= 4.5 ? "AA" : ratio >= 3 ? "AA · grand texte" : "Insuffisant";
  return <div className="space-y-3">
    <div className="grid grid-cols-2 gap-2"><label className="text-[10px] font-semibold text-muted-foreground">Texte<input type="color" value={foreground} onChange={(e) => setForeground(e.target.value)} className="mt-1 block h-9 w-full cursor-pointer rounded-lg border border-border bg-card p-1" /></label><label className="text-[10px] font-semibold text-muted-foreground">Arrière-plan<input type="color" value={background} onChange={(e) => setBackground(e.target.value)} className="mt-1 block h-9 w-full cursor-pointer rounded-lg border border-border bg-card p-1" /></label></div>
    <div className="rounded-xl border border-border p-4 text-center" style={{backgroundColor:background,color:foreground}}><p className="text-lg font-extrabold">VDCrafts</p><p className="mt-1 text-xs">Exemple de texte pour tester la lisibilité.</p></div>
    <div className="flex items-center justify-between rounded-lg bg-muted/50 px-3 py-2"><span className="text-xs font-semibold text-foreground">Ratio {ratio.toFixed(2)}:1</span><span className={`rounded-full px-2 py-1 text-[10px] font-bold ${ratio >= 4.5 ? "bg-emerald-500/10 text-emerald-700" : "bg-amber-500/10 text-amber-700"}`}>{rating}</span></div>
  </div>;
}
