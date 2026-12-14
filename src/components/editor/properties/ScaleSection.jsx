import { useState } from "react";
import { useLang } from "@/lib/i18n/LanguageContext";
import { makeScale, readScale, scaleFrame, SCALE_UNITS } from "@/lib/editor/scale.js";
import { PanelSection } from "../controls";

const fieldClass = "h-8 w-full rounded-md border border-border bg-background px-2 text-sm text-foreground focus-visible:ring-2 focus-visible:ring-ring";
const parse = value => value.trim() ? Number(value.replace(",", ".")) : NaN;

function ScaleForm({ editor, element, scale }) {
  const { lang } = useLang();
  const L = (fr,en) => lang === "en" ? en : fr;
  const [pixels,setPixels] = useState(String(scale?.referencePixels ?? 100));
  const [length,setLength] = useState(String(scale?.referenceLength ?? 1));
  const [unit,setUnit] = useState(scale?.unit ?? "m");
  const pending = makeScale(parse(pixels),parse(length),unit);
  const measured = scaleFrame(element,scale);
  const nf = new Intl.NumberFormat(lang,{maximumSignificantDigits:6});
  return (
    <form className="space-y-2" onSubmit={event => {
      event.preventDefault();
      if (pending) editor.updateSettings({ measurementScale: pending });
    }}>
      <p className="text-[11px] leading-relaxed text-muted-foreground">{L("Associez une longueur connue à une distance du document. La mesure ne dépend pas du zoom.", "Match a known length to a document distance. Measurement is independent of zoom.")}</p>
      <label className="block text-xs font-medium">
        {L("Distance dans le document (px)", "Document distance (px)")}
        <input className={fieldClass} inputMode="decimal" value={pixels} onChange={e=>setPixels(e.target.value)} />
      </label>
      {element && Number.isFinite(element.w) && element.w>0 && <button type="button" className="text-xs font-semibold text-primary hover:underline" onClick={()=>setPixels(String(element.w))}>{L("Utiliser la largeur du cadre sélectionné", "Use selected frame width")}</button>}
      <div className="grid grid-cols-2 gap-2">
        <label className="block text-xs font-medium">{L("Longueur réelle","Real length")}
          <input className={fieldClass} inputMode="decimal" value={length} onChange={e=>setLength(e.target.value)} />
        </label>
        <label className="block text-xs font-medium">{L("Unité","Unit")}
          <select className={fieldClass} value={unit} onChange={e=>setUnit(e.target.value)}>{SCALE_UNITS.map(u=><option key={u} value={u}>{u}</option>)}</select>
        </label>
      </div>
      {!pending && <p role="status" className="text-xs text-destructive">{L("Saisissez des valeurs positives dans les limites autorisées.","Enter positive values within the supported range.")}</p>}
      <div className="flex flex-wrap gap-2">
        <button type="submit" disabled={!pending} className="rounded-md bg-primary px-3 py-1.5 text-xs font-semibold text-primary-foreground disabled:opacity-50">{L("Appliquer l’échelle","Apply scale")}</button>
        {scale && <button type="button" className="rounded-md border border-border px-3 py-1.5 text-xs font-semibold" onClick={()=>editor.updateSettings({measurementScale:null})}>{L("Désactiver","Disable")}</button>}
      </div>
      {scale && <div className="rounded-md border border-border bg-muted/40 p-2 text-xs" role="status">
        <p className="font-semibold">{nf.format(scale.referencePixels)} px = {nf.format(scale.referenceLength)} {scale.unit}</p>
        {measured && <p className="mt-1">{L("Cadre sélectionné","Selected frame")} : {nf.format(measured.width)} × {nf.format(measured.height)} {scale.unit}</p>}
      </div>}
      <p className="text-[10px] leading-relaxed text-muted-foreground">{L("Échelle du document entier. Mesure du cadre non tourné, pas des contours, ni des distances géographiques. Le redimensionnement des objets change leur mesure.", "Whole-document scale. Measures the unrotated frame, not contours or geographical distances. Resizing objects changes their measurement.")}</p>
    </form>
  );
}

export default function ScaleSection({editor,element}) {
  const {lang}=useLang();
  const scale=readScale(editor.doc?.settings?.measurementScale);
  const key=scale ? JSON.stringify(scale) : "disabled";
  return <PanelSection title={lang==="en"?"Scale — calibrated measurements":"Scale — mesures à l’échelle"} defaultOpen={!!scale}>
    <ScaleForm key={key} editor={editor} element={element} scale={scale} />
  </PanelSection>;
}
