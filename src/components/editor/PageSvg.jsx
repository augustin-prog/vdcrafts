import ElementRenderer from "./ElementRenderer";
import { resolveChartElement } from "@/lib/editor/dataModel";

/**
 * Rendu statique d'une page, sans interface ni sélection.
 * Sert à l'aperçu de format et aux exports : le résultat est un vrai SVG
 * complet, identique au contenu du support.
 */
export default function PageSvg({ doc, page, svgRef, className, background = true, idPrefix = "" }) {
  const width = doc?.settings?.width || 1280;
  const height = doc?.settings?.height || 720;
  if (!page) return null;

  const elements = (page.elements || []).filter((el) => el.visible !== false);
  const layers = page.layers?.length ? page.layers : [{ id: "__all", visible: true, opacity: 1 }];
  const inLayer = (id) => elements.filter((el) => el.layerId === id);
  const orphans = elements.filter((el) => !layers.some((l) => l.id === el.layerId));

  return (
    <svg
      ref={svgRef}
      xmlns="http://www.w3.org/2000/svg"
      viewBox={`0 0 ${width} ${height}`}
      width={width}
      height={height}
      className={className}
      data-export-page={idPrefix || undefined}
    >
      {background ? (
        <rect width={width} height={height} fill={page.background || doc.settings?.background || "#ffffff"} />
      ) : null}
      {layers.map((layer) => (
        <g key={layer.id} opacity={layer.visible === false ? 0 : layer.opacity ?? 1}>
          {inLayer(layer.id).map((el) => (
            <ElementRenderer key={el.id} el={resolveChartElement(el, page.elements)} />
          ))}
        </g>
      ))}
      {orphans.map((el) => (
        <ElementRenderer key={el.id} el={resolveChartElement(el, page.elements)} />
      ))}
    </svg>
  );
}