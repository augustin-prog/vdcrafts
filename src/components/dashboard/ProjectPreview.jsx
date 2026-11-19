import { useMemo } from "react";
import { Map as MapIcon } from "lucide-react";
import ElementRenderer from "@/components/editor/ElementRenderer";

export default function ProjectPreview({ doc, className }) {
  const page = doc?.pages?.[0];
  const elements = useMemo(
    () => (page?.elements || []).filter((el) => el.visible !== false && el.type !== "map" && el.type !== "image"),
    [page],
  );
  const hasMap = (page?.elements || []).some((el) => el.type === "map");
  const width = doc?.settings?.width || 1280;
  const height = doc?.settings?.height || 720;

  if (!page) {
    return <div className="h-full w-full bg-muted" />;
  }

  return (
    <div className={className}>
      <svg viewBox={`0 0 ${width} ${height}`} className="h-full w-full" preserveAspectRatio="xMidYMid slice">
        <rect width={width} height={height} fill={page.background || "#ffffff"} />
        {hasMap ? (
          <g opacity="0.9">
            <rect x={width * 0.1} y={height * 0.16} width={width * 0.8} height={height * 0.66} fill="#eef4fb" rx="8" />
            <circle cx={width * 0.38} cy={height * 0.42} r={height * 0.12} fill="#d3e2f2" />
            <circle cx={width * 0.56} cy={height * 0.56} r={height * 0.09} fill="#d3e2f2" />
            <path d={`M${width * 0.2} ${height * 0.72} L${width * 0.34} ${height * 0.36} L${width * 0.46} ${height * 0.72} Z`} fill="#e3edf8" />
          </g>
        ) : null}
        {elements.slice(0, 40).map((el) => (
          <ElementRenderer key={el.id} el={el} />
        ))}
      </svg>
      {!elements.length && !hasMap ? (
        <div className="flex h-full w-full items-center justify-center bg-muted/40 text-muted-foreground">
          <MapIcon className="h-6 w-6 opacity-40" />
        </div>
      ) : null}
    </div>
  );
}