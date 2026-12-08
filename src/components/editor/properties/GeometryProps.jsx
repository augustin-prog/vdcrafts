import { useState } from "react";
import { Plus, Trash2 } from "lucide-react";
import {
  GEO_DEFAULTS,
  GEO_OBJECT_KINDS,
  GEO_POINT_KINDS,
  GEO_UNITS,
  describePoint,
  solveGeometry,
} from "@/lib/editor/geometry";
import { uid } from "@/lib/editor/model";
import {
  ColorField,
  NumberField,
  PanelSection,
  Segmented,
  SelectField,
  SmallButton,
  TextField,
  ToggleRow,
} from "../controls";

const OPERATIONS = [
  { value: "segment", label: "Segment" },
  { value: "line", label: "Droite" },
  { value: "ray", label: "Demi-droite" },
  { value: "vector", label: "Vecteur" },
  { value: "circle", label: "Cercle" },
  { value: "polygon", label: "Polygone (3 points)" },
  { value: "midpoint", label: "Milieu" },
  { value: "intersection", label: "Intersection" },
  { value: "parallel", label: "Parallèle" },
  { value: "perpendicular", label: "Perpendiculaire" },
  { value: "reflect", label: "Symétrie axiale" },
  { value: "rotate", label: "Rotation" },
  { value: "translate", label: "Translation" },
  { value: "polar", label: "Distance imposée" },
  { value: "angle", label: "Angle" },
  { value: "arc", label: "Arc" },
  { value: "protractor", label: "Rapporteur" },
  { value: "curve", label: "Courbe y = f(x)" },
];

const LINE_KINDS = ["segment", "line", "ray", "parallel", "perpendicular"];
const POINT_OPERATIONS = ["midpoint", "intersection", "reflect", "rotate", "translate", "polar"];

const nextName = (points) => {
  const used = new Set(points.map((p) => p.name));
  for (let i = 0; i < 26; i += 1) {
    const letter = String.fromCharCode(65 + i);
    if (!used.has(letter)) return letter;
  }
  return `P${points.length + 1}`;
};

const smallInput =
  "h-6 min-w-0 flex-1 rounded border border-border bg-background px-1 text-[10.5px] text-foreground outline-none focus:border-primary";

export default function GeometryProps({ el, onChange }) {
  const geometry = el.geometry || {};
  const geo = { ...GEO_DEFAULTS, ...geometry };
  const points = geo.points || [];
  const objects = geo.objects || [];
  const curves = geo.curves || [];
  const solved = solveGeometry(geo);
  const [operation, setOperation] = useState("segment");
  const [form, setForm] = useState({ index: 0, angle: 45, dx: 2, dy: 1, distance: 3, radius: 0, expr: "x^2" });

  const patch = (values) => onChange({ geometry: { ...geometry, ...values } });
  const setPoints = (next) => patch({ points: next });
  const setObjects = (next) => patch({ objects: next });
  const setField = (key, value) => setForm((current) => ({ ...current, [key]: value }));

  const lineOptions = objects.filter((o) => LINE_KINDS.includes(o.kind));
  const first = form.a ?? points[0]?.id ?? "";
  const second = form.b ?? points[1]?.id ?? "";
  const third = form.c ?? points[2]?.id ?? "";
  const firstLine = form.ref ?? lineOptions[0]?.id ?? "";
  const OBJ1 = form.obj1 ?? lineOptions[0]?.id ?? "";
  const OBJ2 = form.obj2 ?? lineOptions[1]?.id ?? objects.find((o) => o.kind === "circle")?.id ?? "";

  const distinct = (...ids) => new Set(ids).size === ids.length;

  const canAdd = (() => {
    if (operation === "curve") return Boolean(String(form.expr || "").trim());
    if (["segment", "line", "ray", "vector", "midpoint", "circle"].includes(operation))
      return Boolean(first && second && first !== second);
    if (operation === "polygon") return Boolean(first && second && third && distinct(first, second, third));
    if (operation === "intersection") return Boolean(OBJ1 && OBJ2 && OBJ1 !== OBJ2);
    if (["parallel", "perpendicular", "reflect"].includes(operation)) return Boolean(first && firstLine);
    if (operation === "rotate") return Boolean(first && second && first !== second);
    if (["translate", "polar"].includes(operation)) return Boolean(first);
    if (["angle", "arc"].includes(operation)) return Boolean(first && second && third && distinct(first, second, third));
    if (operation === "protractor") return Boolean(first && second && first !== second);
    return false;
  })();

  const pointSelect = (label, value, onSelect) => (
    <SelectField
      label={label}
      value={value || ""}
      options={points.map((p) => ({ value: p.id, label: `${p.name} — ${describePoint(p, points)}` }))}
      onChange={onSelect}
    />
  );

  const objectSelect = (label, value, onSelect, kinds = LINE_KINDS) => {
    const options = objects.filter((o) => kinds.includes(o.kind)).map((o) => ({ value: o.id, label: GEO_OBJECT_KINDS[o.kind] || o.kind }));
    return (
      <SelectField
        label={label}
        value={value || ""}
        options={options.length ? options : [{ value: "", label: "Aucun objet disponible" }]}
        onChange={onSelect}
      />
    );
  };

  const add = () => {
    if (!canAdd) return;
    const id = uid();

    if (POINT_OPERATIONS.includes(operation)) {
      const point = { id, name: nextName(points), kind: operation };
      if (operation === "midpoint") {
        point.a = first;
        point.b = second;
      } else if (operation === "intersection") {
        point.a = OBJ1;
        point.b = OBJ2;
        point.index = Number(form.index) || 0;
      } else if (operation === "reflect") {
        point.of = first;
        point.over = firstLine;
      } else if (operation === "rotate") {
        point.of = first;
        point.center = second;
        point.angle = Number(form.angle) || 0;
      } else if (operation === "translate") {
        point.of = first;
        point.dx = Number(form.dx) || 0;
        point.dy = Number(form.dy) || 0;
      } else if (operation === "polar") {
        point.of = first;
        point.angle = Number(form.angle) || 0;
        point.distance = Number(form.distance) || 1;
      }
      setPoints([...points, point]);
      return;
    }

    if (operation === "curve") {
      patch({ curves: [...curves, { id, expr: form.expr, color: "#8B5CF6" }] });
      return;
    }

    const object = { id, kind: operation };
    if (["segment", "line", "ray", "vector"].includes(operation)) {
      object.a = first;
      object.b = second;
      object.measure = operation === "segment";
    } else if (operation === "circle") {
      object.center = first;
      if (Number(form.radius) > 0) object.radius = Number(form.radius);
      else object.through = second;
    } else if (operation === "polygon") {
      object.points = [first, second, third];
    } else if (["parallel", "perpendicular"].includes(operation)) {
      object.through = first;
      object.ref = firstLine;
    } else if (operation === "angle") {
      object.a = first;
      object.vertex = second;
      object.b = third;
    } else if (operation === "arc") {
      object.center = first;
      object.a = second;
      object.b = third;
    } else if (operation === "protractor") {
      object.center = first;
      object.a = second;
      object.radius = 2.2;
    }
    setObjects([...objects, object]);
  };

  const removePoint = (id) => {
    setPoints(points.filter((p) => p.id !== id));
    setObjects(
      objects.filter((o) => {
        const refs = [o.a, o.b, o.center, o.through, o.vertex, o.of, ...(o.points || [])];
        return !refs.includes(id);
      }),
    );
  };

  const frameAll = () => {
    if (!solved.points.length) return;
    const xs = solved.points.map((p) => p.x);
    const ys = solved.points.map((p) => p.y);
    const padX = Math.max(1, (Math.max(...xs) - Math.min(...xs)) * 0.25);
    const padY = Math.max(1, (Math.max(...ys) - Math.min(...ys)) * 0.25);
    patch({
      xMin: Math.round((Math.min(...xs) - padX) * 10) / 10,
      xMax: Math.round((Math.max(...xs) + padX) * 10) / 10,
      yMin: Math.round((Math.min(...ys) - padY) * 10) / 10,
      yMax: Math.round((Math.max(...ys) + padY) * 10) / 10,
    });
  };

  const updatePoint = (index, values) => {
    setPoints(points.map((p, i) => (i === index ? { ...p, ...values } : p)));
  };

  return (
    <>
      <PanelSection title="Repère">
        <div className="grid grid-cols-2 gap-1.5">
          <NumberField label="x min" value={geo.xMin} step={0.5} onChange={(v) => patch({ xMin: v })} />
          <NumberField label="x max" value={geo.xMax} step={0.5} onChange={(v) => patch({ xMax: v })} />
          <NumberField label="y min" value={geo.yMin} step={0.5} onChange={(v) => patch({ yMin: v })} />
          <NumberField label="y max" value={geo.yMax} step={0.5} onChange={(v) => patch({ yMax: v })} />
        </div>
        <SelectField label="Unité" value={geo.unit} options={GEO_UNITS} onChange={(v) => patch({ unit: v })} />
        <NumberField
          label="Magnétisme de la grille (0 = libre)"
          value={geo.snap}
          min={0}
          step={0.1}
          onChange={(v) => patch({ snap: Math.max(0, v) })}
        />
        <SmallButton variant="outline" className="w-full" onClick={frameAll}>
          Cadrer sur la construction
        </SmallButton>
      </PanelSection>

      <PanelSection title="Affichage" defaultOpen={false}>
        <ToggleRow label="Grille" checked={geo.grid} onChange={(v) => patch({ grid: v })} />
        <ToggleRow label="Axes" checked={geo.axes} onChange={(v) => patch({ axes: v })} />
        <ToggleRow label="Graduations" checked={geo.graduations} onChange={(v) => patch({ graduations: v })} />
        <ToggleRow label="Noms des points" checked={geo.labels} onChange={(v) => patch({ labels: v })} />
        <ToggleRow label="Coordonnées" checked={geo.coords} onChange={(v) => patch({ coords: v })} />
        <ToggleRow label="Mesures" checked={geo.measures} onChange={(v) => patch({ measures: v })} />
        <ColorField label="Trait" value={el.style.stroke} onChange={(v) => onChange({ style: { ...el.style, stroke: v } })} />
        <ColorField
          label="Accent"
          value={el.style.accent || "#2475ED"}
          onChange={(v) => onChange({ style: { ...el.style, accent: v } })}
        />
      </PanelSection>

      <PanelSection title={`Points (${points.length})`}>
        <div className="space-y-1.5">
          {points.map((point, index) => (
            <div key={point.id} className="rounded-md border border-border bg-card p-1.5">
              <div className="flex items-center gap-1">
                <input
                  value={point.name || ""}
                  onChange={(event) => updatePoint(index, { name: event.target.value })}
                  className={`${smallInput} w-10 flex-none font-semibold`}
                  aria-label="Nom du point"
                />
                <span className="min-w-0 flex-1 truncate text-[9.5px] text-muted-foreground">
                  {describePoint(point, points)}
                </span>
                <button
                  type="button"
                  onClick={() => removePoint(point.id)}
                  aria-label="Supprimer le point"
                  className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </div>
              {(!point.kind || point.kind === "free") && (
                <div className="mt-1 flex items-center gap-1">
                  <input
                    type="number"
                    value={Number.isFinite(point.x) ? point.x : 0}
                    step={0.1}
                    onChange={(event) => updatePoint(index, { x: Number(event.target.value) })}
                    className={smallInput}
                    aria-label="Abscisse"
                  />
                  <input
                    type="number"
                    value={Number.isFinite(point.y) ? point.y : 0}
                    step={0.1}
                    onChange={(event) => updatePoint(index, { y: Number(event.target.value) })}
                    className={smallInput}
                    aria-label="Ordonnée"
                  />
                </div>
              )}
              {point.kind === "rotate" || point.kind === "polar" ? (
                <div className="mt-1 grid grid-cols-2 gap-1.5">
                  <NumberField
                    label="Angle (°)"
                    value={point.angle ?? 0}
                    step={5}
                    onChange={(value) => updatePoint(index, { angle: value })}
                  />
                  {point.kind === "polar" ? (
                    <NumberField
                      label="Distance"
                      value={point.distance ?? 1}
                      step={0.5}
                      onChange={(value) => updatePoint(index, { distance: value })}
                    />
                  ) : null}
                </div>
              ) : null}
            </div>
          ))}
          <SmallButton
            icon={Plus}
            variant="outline"
            className="w-full"
            onClick={() => setPoints([...points, { id: uid(), name: nextName(points), kind: "free", x: 0, y: 0 }])}
          >
            Ajouter un point libre
          </SmallButton>
        </div>
      </PanelSection>

      <PanelSection title={`Objets (${objects.length})`} defaultOpen={false}>
        <div className="space-y-1">
          {objects.map((object, index) => {
            const pointLabel = id => points.find(p=>p.id===id)?.name || id;
            const update = patch => setObjects(objects.map((item,i)=>i===index?{...item,...patch}:item));
            const references = [["a","Point A"],["b","Point B"],["center","Centre"],["through","Point de passage"],["vertex","Sommet"]].filter(([key])=>typeof object[key]==="string");
            return <details key={object.id} className="rounded-md border border-border bg-card p-2">
              <summary className="cursor-pointer text-[11px] font-semibold">{GEO_OBJECT_KINDS[object.kind] || object.kind} {index+1}</summary>
              <div className="mt-2 space-y-2">
                {references.map(([key,label])=><SelectField key={key} label={label} value={object[key]} options={points.map(p=>({value:p.id,label:p.name||p.id}))} onChange={value=>update({[key]:value})}/>)}
                {Array.isArray(object.points)&&<p className="text-[10px]">Sommets : {object.points.map(pointLabel).join(", ")}</p>}
                {object.ref&&<p className="text-[10px]">Objet de référence : {GEO_OBJECT_KINDS[objects.find(o=>o.id===object.ref)?.kind]||object.ref}</p>}
                {typeof object.radius==="number"&&<NumberField label="Rayon" min={0.01} step={0.1} value={object.radius} onChange={value=>update({radius:Math.max(0.01,value)})}/>}
                {["segment","vector","circle","angle"].includes(object.kind)&&<ToggleRow label="Afficher la mesure" checked={object.measure!==false} onChange={value=>update({measure:value})}/>}
                <SmallButton icon={Trash2} variant="outline" onClick={()=>setObjects(objects.filter((_,i)=>i!==index))}>Supprimer cet objet</SmallButton>
              </div>
            </details>;
          })}
          {curves.map((curve, index) => (
            <div key={curve.id} className="flex items-center gap-1 rounded-md border border-border bg-card px-1.5 py-1">
              <span className="min-w-0 flex-1 truncate font-mono text-[10px] text-foreground">y = {curve.expr}</span>
              <button
                type="button"
                onClick={() => patch({ curves: curves.filter((_, i) => i !== index) })}
                aria-label="Supprimer la courbe"
                className="rounded p-0.5 text-muted-foreground transition-colors hover:bg-destructive/10 hover:text-destructive"
              >
                <Trash2 className="h-3 w-3" />
              </button>
            </div>
          ))}
          {!objects.length && !curves.length ? (
            <p className="text-[10px] text-muted-foreground">Aucun objet pour l'instant.</p>
          ) : null}
        </div>
        {solved.errors.length ? (
          <div className="rounded-md border border-destructive/30 bg-destructive/5 p-2 text-[10px] leading-relaxed text-destructive">
            {solved.errors.slice(0, 3).map((error) => (
              <p key={error}>{error}</p>
            ))}
          </div>
        ) : null}
      </PanelSection>

      <PanelSection title="Construire">
        <SelectField label="Opération" value={operation} options={OPERATIONS} onChange={setOperation} />

        {["segment", "line", "ray", "vector", "midpoint"].includes(operation) ? (
          <>
            {pointSelect("Premier point", first, (v) => setField("a", v))}
            {pointSelect("Second point", second, (v) => setField("b", v))}
          </>
        ) : null}

        {operation === "circle" ? (
          <>
            {pointSelect("Centre", first, (v) => setField("a", v))}
            {pointSelect("Point du cercle", second, (v) => setField("b", v))}
            <NumberField
              label="Rayon imposé (0 = via le point)"
              value={form.radius}
              min={0}
              step={0.5}
              onChange={(v) => setField("radius", v)}
            />
          </>
        ) : null}

        {operation === "polygon" ? (
          <>
            {pointSelect("Sommet 1", first, (v) => setField("a", v))}
            {pointSelect("Sommet 2", second, (v) => setField("b", v))}
            {pointSelect("Sommet 3", third, (v) => setField("c", v))}
          </>
        ) : null}

        {operation === "intersection" ? (
          <>
            {objectSelect("Premier objet", OBJ1, (v) => setField("obj1", v), [...LINE_KINDS, "circle"])}
            {objectSelect("Second objet", OBJ2, (v) => setField("obj2", v), [...LINE_KINDS, "circle"])}
            <Segmented
              value={String(form.index)}
              onChange={(v) => setField("index", Number(v))}
              options={[
                { value: "0", label: "Solution 1" },
                { value: "1", label: "Solution 2" },
              ]}
            />
          </>
        ) : null}

        {["parallel", "perpendicular"].includes(operation) ? (
          <>
            {pointSelect("Point de passage", first, (v) => setField("a", v))}
            {objectSelect("Droite de référence", firstLine, (v) => setField("ref", v))}
          </>
        ) : null}

        {operation === "reflect" ? (
          <>
            {pointSelect("Point à transformer", first, (v) => setField("a", v))}
            {objectSelect("Axe de symétrie", firstLine, (v) => setField("ref", v))}
          </>
        ) : null}

        {operation === "rotate" ? (
          <>
            {pointSelect("Point à transformer", first, (v) => setField("a", v))}
            {pointSelect("Centre de rotation", second, (v) => setField("b", v))}
            <NumberField label="Angle (°)" value={form.angle} step={5} onChange={(v) => setField("angle", v)} />
          </>
        ) : null}

        {operation === "translate" ? (
          <>
            {pointSelect("Point à transformer", first, (v) => setField("a", v))}
            <div className="grid grid-cols-2 gap-1.5">
              <NumberField label="dx" value={form.dx} step={0.5} onChange={(v) => setField("dx", v)} />
              <NumberField label="dy" value={form.dy} step={0.5} onChange={(v) => setField("dy", v)} />
            </div>
          </>
        ) : null}

        {operation === "polar" ? (
          <>
            {pointSelect("Point de départ", first, (v) => setField("a", v))}
            <div className="grid grid-cols-2 gap-1.5">
              <NumberField label="Angle (°)" value={form.angle} step={5} onChange={(v) => setField("angle", v)} />
              <NumberField label="Distance" value={form.distance} step={0.5} onChange={(v) => setField("distance", v)} />
            </div>
          </>
        ) : null}

        {operation === "angle" ? (
          <>
            {pointSelect("Premier côté", first, (v) => setField("a", v))}
            {pointSelect("Sommet", second, (v) => setField("b", v))}
            {pointSelect("Second côté", third, (v) => setField("c", v))}
          </>
        ) : null}

        {operation === "arc" ? (
          <>
            {pointSelect("Centre", first, (v) => setField("a", v))}
            {pointSelect("Début", second, (v) => setField("b", v))}
            {pointSelect("Fin", third, (v) => setField("c", v))}
          </>
        ) : null}

        {operation === "protractor" ? (
          <>
            {pointSelect("Centre", first, (v) => setField("a", v))}
            {pointSelect("Repère 0°", second, (v) => setField("b", v))}
          </>
        ) : null}

        {operation === "curve" ? (
          <TextField
            label="Expression f(x)"
            value={form.expr}
            hint="sin(x), x^2, 1/x, sqrt(x)… Aucune fonction du navigateur n'est exécutée."
            onChange={(v) => setField("expr", v)}
          />
        ) : null}

        <SmallButton variant="primary" className="w-full" onClick={add} disabled={!canAdd}>
          Ajouter
        </SmallButton>
        <p className="text-[9.5px] leading-relaxed text-muted-foreground">
          Sélectionnez la construction, puis déplacez ses points libres pour modifier les objets liés. Les points construits dépendent de leurs références et ne peuvent pas être déplacés librement. Pour déplacer toute la figure, utilisez Position et taille.
        </p>
        <p className="text-[9.5px] leading-relaxed text-muted-foreground">
          Points : {Object.values(GEO_POINT_KINDS).join(" · ")}
        </p>
      </PanelSection>
    </>
  );
}