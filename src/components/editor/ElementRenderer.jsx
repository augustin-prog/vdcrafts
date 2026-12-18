import { dashArray } from "@/lib/editor/constants";
import { useState } from "react";
import { useFileImage } from "@/lib/editor/useFileUrl";
import { useLang } from "@/lib/i18n/LanguageContext";
import ShapeFigure from "./figures/ShapeFigure";
import LineFigure from "./figures/LineFigure";
import IconFigure from "./figures/IconFigure";
import ChartFigure from "./figures/ChartFigure";
import LegendFigure from "./figures/LegendFigure";
import TableFigure from "./figures/TableFigure";
import TimelineFigure from "./figures/TimelineFigure";
import GraphFigure from "./figures/GraphFigure";
import QuizFigure from "./figures/QuizFigure";
import ScienceFigure from "./figures/ScienceFigure";
import GeometryFigure from "./figures/GeometryFigure";
import SimulationFigure from "./figures/SimulationFigure";
import FormulaFigure from "./figures/FormulaFigure";
import MathFigure from "./figures/MathFigure";
import MapShape from "./MapShape";

function TextBody({ el }) {
  const lines = String(el.text || "").split("\n");
  const fs = el.style.fontSize || 20;
  const anchor = el.style.align === "center" ? "middle" : el.style.align === "right" ? "end" : "start";
  const x = el.style.align === "center" ? el.w / 2 : el.style.align === "right" ? el.w : 0;
  return (
    <text
      fontSize={fs}
      fill={el.style.textColor}
      fontFamily={el.style.fontFamily}
      fontWeight={el.style.fontWeight}
      fontStyle={el.style.italic ? "italic" : "normal"}
      textAnchor={anchor}
      dominantBaseline="hanging"
    >
      {lines.map((line, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : fs * 1.25}>
          {line || " "}
        </tspan>
      ))}
    </text>
  );
}

function ImageBody({ el }) {
  const { url, status, retryCount, retryImage } = useFileImage(el.fileUri, el.src);
  const { lang } = useLang();
  const [failedUrl, setFailedUrl] = useState("");
  const failed = status === "error" || (!!url && failedUrl === url + ":" + retryCount);
  if (!url || failed) {
    return (
      <g data-imported-image-state={failed ? "error" : "pending"}>
        <rect width={el.w} height={el.h} rx={6} fill="#eef3fb" stroke="#c9d8e9" strokeDasharray="6 5" />
        <text x={el.w / 2} y={el.h / 2} textAnchor="middle" fontSize={Math.max(11, el.w / 24)} fill="#7f95b3" fontFamily="Manrope, sans-serif">
          {failed ? (lang === "en" ? "Image unavailable" : "Image indisponible") : (lang === "en" ? "Loading image…" : "Chargement…")}
        </text>
      </g>
    );
  }
  return (
    <image
      key={url + ":" + retryCount}
      href={url}
      data-imported-image-state="ready"
      data-private-image={el.fileUri ? "true" : undefined}
      onError={() => {
        if (el.fileUri && retryCount === 0) retryImage?.();
        else setFailedUrl(url + ":" + retryCount);
      }}
      width={el.w}
      height={el.h}
      preserveAspectRatio={el.fit === "contain" ? "xMidYMid meet" : "xMidYMid slice"}
      style={{ pointerEvents: "none" }}
    />
  );
}

export default function ElementRenderer({
  el,
  paintMode = false,
  territoryMode = "paint",
  onTerritoryClick,
  onPointerDown,
  onDoubleClick,
  animationStyle,
  animationKey,
  graphApi,
  geometryApi,
}) {
  if (!el || el.visible === false) return null;

  const sw = el.style.strokeWidth ?? 1.5;
  const dash = dashArray(el.style.dash);
  const pattern = el.style.pattern && el.style.pattern !== "none" ? el.style.pattern : null;
  const fillValue =
    pattern === "gradient"
      ? `url(#grad-${el.id})`
      : pattern
        ? `url(#pat-${el.id})`
        : el.style.fill;

  const arrowScale = Math.min(4, Math.max(0.4, Number(el.dims?.arrowSize) || 1));

  const defs = (
    <defs>
      <marker id={`mk-${el.id}-end`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth={4 * arrowScale} markerHeight={4 * arrowScale} orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill={el.style.stroke} />
      </marker>
      <marker id={`mk-${el.id}-start`} viewBox="0 0 10 10" refX="8" refY="5" markerWidth={4 * arrowScale} markerHeight={4 * arrowScale} orient="auto-start-reverse">
        <path d="M0 0 L10 5 L0 10 z" fill={el.style.stroke} />
      </marker>
      {pattern && pattern !== "gradient" ? (
        <pattern
          id={`pat-${el.id}`}
          width="9"
          height="9"
          patternUnits="userSpaceOnUse"
          patternTransform={pattern === "hatch-d" ? "rotate(45)" : undefined}
        >
          <rect width="9" height="9" fill={el.style.fill} fillOpacity="0.4" />
          {pattern === "hatch-h" && <line x1="0" y1="4.5" x2="9" y2="4.5" stroke={el.style.stroke} strokeWidth="1.4" />}
          {pattern === "hatch-v" && <line x1="4.5" y1="0" x2="4.5" y2="9" stroke={el.style.stroke} strokeWidth="1.4" />}
          {pattern === "hatch-d" && <line x1="0" y1="0" x2="0" y2="9" stroke={el.style.stroke} strokeWidth="1.4" />}
          {pattern === "cross" && (
            <g stroke={el.style.stroke} strokeWidth="1.2">
              <line x1="0" y1="4.5" x2="9" y2="4.5" />
              <line x1="4.5" y1="0" x2="4.5" y2="9" />
            </g>
          )}
          {pattern === "dots" && <circle cx="4.5" cy="4.5" r="1.5" fill={el.style.stroke} />}
        </pattern>
      ) : null}
      {pattern === "gradient" ? (
        <linearGradient id={`grad-${el.id}`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor={el.style.fill} stopOpacity="0.95" />
          <stop offset="100%" stopColor={el.style.stroke} stopOpacity="0.35" />
        </linearGradient>
      ) : null}
    </defs>
  );

  let body = null;
  let hit = null;

  switch (el.type) {
    case "shape":
      body = (
        <ShapeFigure
          kind={el.shape}
          w={el.w}
          h={el.h}
          style={{ ...el.style, fill: fillValue }}
        />
      );
      break;
    case "icon":
      body = <IconFigure icon={el.icon} w={el.w} h={el.h} style={{ ...el.style, fill: fillValue }} />;
      break;
    case "text":
      body = <TextBody el={el} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "line":
      body = (
        <LineFigure
          el={el}
          strokeColor={el.style.stroke}
          strokeWidth={sw}
          dash={dash}
          markerEnd={el.arrowEnd ? `url(#mk-${el.id}-end)` : undefined}
          markerStart={el.arrowStart ? `url(#mk-${el.id}-start)` : undefined}
        />
      );
      hit = (
        <path
          d={
            el.points && el.points.length > 1
              ? el.points.map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ")
              : ""
          }
          fill="none"
          stroke="transparent"
          strokeWidth={Math.max(16, sw * 3)}
          strokeLinecap="round"
        />
      );
      break;
    case "draw":
      body = (
        <LineFigure
          el={el}
          strokeColor={el.style.stroke}
          strokeWidth={sw}
          dash={dash}
        />
      );
      hit = (
        <path
          d={(el.points || []).map((p, i) => `${i === 0 ? "M" : "L"}${p.x} ${p.y}`).join(" ")}
          fill="none"
          stroke="transparent"
          strokeWidth={Math.max(16, sw * 2)}
          strokeLinecap="round"
        />
      );
      break;
    case "map":
      body = (
        <MapShape
          el={el}
          paintMode={paintMode}
          territoryMode={territoryMode}
          onTerritoryClick={onTerritoryClick}
        />
      );
      break;
    case "image":
      body = <ImageBody el={el} />;
      break;
    case "chart":
      body = <ChartFigure chart={el.chart} w={el.w} h={el.h} style={el.style} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "legend":
      body = <LegendFigure legend={el.legend} w={el.w} h={el.h} style={el.style} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "table":
      body = <TableFigure table={el.table} w={el.w} h={el.h} style={el.style} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "timeline":
      body = <TimelineFigure timeline={el.timeline} w={el.w} h={el.h} style={el.style} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "graph":
      body = (
        <GraphFigure
          graph={el.graph}
          w={el.w}
          h={el.h}
          style={el.style}
          markerId={`gr-${el.id}`}
          api={graphApi}
        />
      );
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "quiz":
      body = <QuizFigure el={el} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "science":
      body = <ScienceFigure symbol={el.symbol} w={el.w} h={el.h} style={el.style} dims={el.dims} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "geometry":
      body = <GeometryFigure el={el} w={el.w} h={el.h} style={el.style} api={geometryApi} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "sim":
      body = <SimulationFigure el={el} w={el.w} h={el.h} style={el.style} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "math":
      body = <MathFigure el={el} w={el.w} h={el.h} style={el.style} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "formula":
      body = <FormulaFigure formula={el.formula} w={el.w} h={el.h} style={el.style} />;
      hit = <rect width={el.w} height={el.h} fill="transparent" />;
      break;
    case "button":
      body = (
        <g>
          <rect
            width={el.w}
            height={el.h}
            rx={el.shape === "pill" ? el.h / 2 : el.shape === "rect" ? el.style.radius ?? 6 : 4}
            fill={el.style.fill}
            stroke={el.style.stroke}
            strokeWidth={sw}
            fillOpacity={el.style.fillOpacity ?? 1}
          />
          <text
            x={el.w / 2}
            y={el.h / 2}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={el.style.fontSize}
            fontWeight={el.style.fontWeight}
            fill={el.style.textColor}
            fontFamily={el.style.fontFamily}
          >
            {el.text}
          </text>
        </g>
      );
      break;
    default:
      body = <rect width={el.w} height={el.h} fill={fillValue} stroke={el.style.stroke} strokeWidth={sw} />;
  }

  // Position et rotation restent portées par le groupe extérieur. Les animations
  // CSS (rotation, échelle) s'appliquent à un groupe intérieur dont l'origine est
  // le centre exact de l'objet : elles ne peuvent donc ni déplacer l'objet ni le
  // faire pivoter autour du centre du support.
  const cx = (el.w || 0) / 2;
  const cy = (el.h || 0) / 2;

  return (
    <g
      data-el-id={el.id}
      transform={`translate(${el.x + cx} ${el.y + cy}) rotate(${el.rotation || 0})`}
      opacity={el.opacity ?? 1}
      style={{ cursor: el.locked ? "default" : "move" }}
      onPointerDown={onPointerDown ? (event) => onPointerDown(event, el) : undefined}
      onDoubleClick={onDoubleClick ? (event) => onDoubleClick(event, el) : undefined}
    >
      {defs}
      <g key={animationKey} style={animationStyle}>
        <g transform={`translate(${-cx} ${-cy})`}>
          {hit}
          {body}
        </g>
      </g>
    </g>
  );
}