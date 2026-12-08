import { useRef, useState } from "react";
import {
  depthOf,
  descendantsOf,
  edgePath,
  graphNodes,
  isHidden,
  moveNodes,
  nodeById,
} from "@/lib/editor/graphModel";

const LEVEL_COLORS = ["#2475ED", "#12CBE8", "#28C98B", "#FACC35", "#8B5CF6", "#FB923C"];

function wrapLines(text, maxChars, maxLines = 4) {
  const lines = [];
  String(text ?? "")
    .split("\n")
    .forEach((raw) => {
      let line = "";
      raw.split(/\s+/).filter(Boolean).forEach((word) => {
        if (!line) line = word;
        else if (`${line} ${word}`.length <= maxChars) line += ` ${word}`;
        else {
          lines.push(line);
          line = word;
        }
      });
      if (line) lines.push(line);
    });
  return lines.slice(0, maxLines);
}

function pointFromSvg(svg, event) {
  if (!svg) return { x: event.clientX, y: event.clientY };
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: event.clientX, y: event.clientY };
  const point = svg.createSVGPoint();
  point.x = event.clientX;
  point.y = event.clientY;
  return point.matrixTransform(matrix.inverse());
}

export default function GraphFigure({ graph = {}, w, h, style = {}, markerId, api }) {
  const nodes = graphNodes(graph);
  const [drag, setDrag] = useState(null);
  const dragRef = useRef(null);
  const editable = Boolean(api?.editable);

  const ink = style.textColor || "#0b1b33";
  const font = style.fontFamily || "Manrope, sans-serif";
  const edgeColor = graph.edgeColor || "#7f95b3";
  const edgeWidth = Math.max(1, Number(graph.edgeWidth) || 1.8);

  const offsetFor = (id) => {
    if (!drag || !drag.ids.includes(id)) return { x: 0, y: 0 };
    return { x: drag.dx, y: drag.dy };
  };

  const positioned = (node) => {
    const offset = offsetFor(node.id);
    return { ...node, x: node.x + offset.x, y: node.y + offset.y };
  };

  const startDrag = (event, node) => {
    if (!editable) return;
    event.stopPropagation();
    api?.onSelect?.(node.id);
    const svg = event.currentTarget.ownerSVGElement;
    const start = pointFromSvg(svg, event);
    const ids =
      graph.kind === "mind"
        ? [node.id, ...descendantsOf(graph, node.id).map((child) => child.id)]
        : [node.id];
    const origins = {};
    ids.forEach((id) => {
      const target = nodeById(graph, id);
      if (target) origins[id] = { x: target.x, y: target.y };
    });
    dragRef.current = { start, ids, origins, moved: false, dx: 0, dy: 0 };

    const move = (moveEvent) => {
      const point = pointFromSvg(svg, moveEvent);
      const dx = point.x - start.x;
      const dy = point.y - start.y;
      if (!dragRef.current?.moved && Math.hypot(dx, dy) < 2) return;
      dragRef.current = { ...dragRef.current, moved: true, dx, dy };
      setDrag({ ...dragRef.current });
    };

    const up = () => {
      window.removeEventListener("pointermove", move);
      const current = dragRef.current;
      dragRef.current = null;
      setDrag(null);
      if (!current?.moved) return;
      const positions = {};
      current.ids.forEach((id) => {
        const origin = current.origins[id];
        if (origin) positions[id] = { x: Math.round(origin.x + current.dx), y: Math.round(origin.y + current.dy) };
      });
      api?.onChange?.(moveNodes(graph, positions));
    };

    window.addEventListener("pointermove", move);
    window.addEventListener("pointerup", up, { once: true });
  };

  const fontSize = Math.max(9, Math.min(18, (nodes[0]?.h || 56) * 0.3));

  return (
    <g>
      <defs>
        <marker
          id={markerId}
          viewBox="0 0 10 10"
          refX="8"
          refY="5"
          markerWidth="4"
          markerHeight="4"
          orient="auto-start-reverse"
        >
          <path d="M0 0 L10 5 L0 10 z" fill={edgeColor} />
        </marker>
      </defs>

      <rect width={w} height={h} fill="transparent" />

      {nodes
        .filter((node) => node.parentId && !isHidden(graph, node))
        .map((node) => {
          const parent = nodeById(graph, node.parentId);
          if (!parent || isHidden(graph, parent)) return null;
          const from = positioned(parent);
          const to = positioned(node);
          const midX = (from.x + from.w / 2 + to.x + to.w / 2) / 2;
          const midY = (from.y + from.h / 2 + to.y + to.h / 2) / 2;
          return (
            <g key={`edge-${node.id}`} pointerEvents="none">
              <path
                d={edgePath(from, to, graph.edgeStyle)}
                fill="none"
                stroke={edgeColor}
                strokeWidth={edgeWidth}
                strokeLinecap="round"
                markerEnd={graph.arrow ? `url(#${markerId})` : undefined}
              />
              {node.edgeLabel ? (
                <text
                  x={midX}
                  y={midY}
                  textAnchor="middle"
                  fontSize={fontSize * 0.72}
                  fill={ink}
                  fillOpacity="0.7"
                  fontFamily={font}
                  style={{ paintOrder: "stroke" }}
                  stroke="#ffffff"
                  strokeWidth={fontSize * 0.3}
                >
                  {node.edgeLabel}
                </text>
              ) : null}
            </g>
          );
        })}

      {nodes
        .filter((node) => !isHidden(graph, node))
        .map((node) => {
          const placed = positioned(node);
          const depth = depthOf(graph, node);
          const levelColor = LEVEL_COLORS[depth % LEVEL_COLORS.length];
          const useLevel = graph.showLevelColors && graph.kind === "mind" && node.fill === "#ffffff" && depth > 0;
          const fill = useLevel ? levelColor : node.fill;
          const textColor = useLevel ? "#ffffff" : node.textColor;
          const radius = node.shape === "pill" ? node.h / 2 : node.shape === "ellipse" ? node.h / 2 : Math.min(12, node.h * 0.22);
          const fontSize = Math.max(6,Math.min(72,Number(node.fontSize)||Math.max(9,Math.min(18,node.h*0.3))));
          const maxChars = Math.max(6, Math.floor((node.w - 16) / (fontSize * 0.56)));
          const lines = wrapLines(node.text, maxChars);
          const lineHeight = fontSize * 1.22;
          const textTop = node.h / 2 - ((lines.length - 1) * lineHeight) / 2 + fontSize * 0.34;
          const hidden = descendantsOf(graph, node.id).length;
          const selected = api?.selectedNodeId === node.id;

          return (
            <g
              key={node.id}
              transform={`translate(${placed.x} ${placed.y})`}
              onPointerDown={(event) => startDrag(event, node)}
              onDoubleClick={(event) => {
                if (!api?.onEdit) return;
                event.stopPropagation();
                api.onEdit(node.id);
              }}
              style={{ cursor: editable ? "move" : "pointer" }}
            >
              <title>{node.note || node.text}</title>
              {node.shape === "ellipse" ? (
                <ellipse
                  cx={node.w / 2}
                  cy={node.h / 2}
                  rx={node.w / 2}
                  ry={node.h / 2}
                  fill={fill}
                  stroke={selected ? "#12CBE8" : edgeColor}
                  strokeWidth={selected ? 2.4 : 1.2}
                />
              ) : (
                <rect
                  width={node.w}
                  height={node.h}
                  rx={radius}
                  fill={fill}
                  stroke={selected ? "#12CBE8" : edgeColor}
                  strokeWidth={selected ? 2.4 : 1.2}
                />
              )}

              {node.image ? (
                <image
                  href={node.image}
                  x={6}
                  y={node.h / 2 - (node.h - 12) / 2}
                  width={node.h - 12}
                  height={node.h - 12}
                  preserveAspectRatio="xMidYMid slice"
                  style={{ pointerEvents: "none" }}
                />
              ) : null}

              <text
                x={node.image ? node.h + 2 : node.w / 2}
                y={textTop}
                textAnchor={node.image ? "start" : "middle"}
                fontSize={fontSize}
                fontWeight="600"
                fill={textColor}
                fontFamily={node.fontFamily || font}
              >
                {lines.map((line, index) => (
                  <tspan key={index} x={node.image ? node.h + 2 : node.w / 2} dy={index === 0 ? 0 : lineHeight}>
                    {line || " "}
                  </tspan>
                ))}
              </text>

              {hidden && editable ? (
                <g
                  transform={`translate(${node.w - 9} ${node.h - 9})`}
                  onPointerDown={(event) => event.stopPropagation()}
                  onClick={(event) => {
                    event.stopPropagation();
                    api?.onToggleCollapse?.(node.id);
                  }}
                  style={{ cursor: "pointer" }}
                >
                  <circle r={fontSize * 0.75} fill={node.collapsed ? "#2475ED" : "#ffffff"} stroke={edgeColor} strokeWidth="1" />
                  <text
                    textAnchor="middle"
                    dominantBaseline="central"
                    fontSize={fontSize * 0.62}
                    fontWeight="700"
                    fill={node.collapsed ? "#ffffff" : ink}
                    fontFamily={font}
                  >
                    {node.collapsed ? hidden : "−"}
                  </text>
                </g>
              ) : null}

              {node.link ? (
                <circle cx={9} cy={9} r={3} fill="#12CBE8">
                  <title>{node.link}</title>
                </circle>
              ) : null}
            </g>
          );
        })}

      {!nodes.length ? (
        <text x={w / 2} y={h / 2} textAnchor="middle" fontSize={fontSize} fill={ink} fillOpacity="0.55" fontFamily={font}>
          Ajoutez un premier bloc.
        </text>
      ) : null}
    </g>
  );
}