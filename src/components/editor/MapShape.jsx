import { useEffect, useMemo, useState } from "react";
import { buildMapData, loadMap, loadMapFromSource } from "@/lib/editor/maps";

export default function MapShape({ el, paintMode, onTerritoryClick }) {
  const mapId = el.map?.id || "world";
  const geoSource = el.geoSource;
  const geoKey = geoSource ? JSON.stringify(geoSource) : "";
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  const custom = useMemo(() => (el.customGeo ? buildMapData(el.customGeo) : null), [el.customGeo]);

  useEffect(() => {
    if (custom) return undefined;
    let alive = true;
    setFailed(false);
    setData(null);
    const loader = geoKey ? loadMapFromSource(JSON.parse(geoKey)) : loadMap(mapId);
    loader
      .then((d) => {
        if (alive) setData(d);
      })
      .catch(() => {
        if (alive) setFailed(true);
      });
    return () => {
      alive = false;
    };
  }, [mapId, custom, geoKey]);

  const source = custom || data;

  if (!source) {
    return (
      <g>
        <rect
          width={el.w}
          height={el.h}
          rx={8}
          fill={failed ? "#fdf1e0" : "#f2f6fb"}
          stroke={failed ? "#e8863c" : "#dbe3ee"}
          strokeDasharray="6 5"
        />
        <text
          x={el.w / 2}
          y={el.h / 2}
          textAnchor="middle"
          fontSize={Math.max(11, el.w / 45)}
          fill={failed ? "#8a5a1a" : "#5f7189"}
          fontFamily="Manrope, sans-serif"
        >
          {failed ? "Fond de carte indisponible (connexion)" : "Chargement du fond de carte…"}
        </text>
      </g>
    );
  }

  if (!source.features.length) {
    return (
      <g>
        <rect width={el.w} height={el.h} rx={8} fill="#f7f9fc" stroke="#dbe3ee" strokeDasharray="6 5" />
        <text x={el.w / 2} y={el.h / 2} textAnchor="middle" fontSize={Math.max(11, el.w / 48)} fill="#5f7189">
          Aucune entité ne correspond à ce filtre
        </text>
      </g>
    );
  }

  const scale = Math.min(el.w / source.width, el.h / source.height);
  const offX = (el.w - source.width * scale) / 2;
  const offY = (el.h - source.height * scale) / 2;
  const fills = el.map?.fills || {};
  const hidden = new Set(el.map?.hidden || []);
  const showBorders = el.map?.showBorders !== false;
  const showNames = Boolean(el.map?.showNames);
  const baseColor = el.map?.baseColor || "#dbe6f2";
  const borderColor = el.map?.borderColor || "#7f95b3";
  const labelSize = source.width / 105;
  const areaThreshold = source.width * source.height * 0.0022;

  return (
    <g transform={`translate(${offX} ${offY}) scale(${scale})`}>
      {source.features.map((feature) => {
        if (hidden.has(feature.id)) return null;
        const fill = fills[feature.id] || baseColor;
        const isFilled = Boolean(fills[feature.id]);
        return (
          <path
            key={feature.id}
            d={feature.d}
            fill={fill}
            fillOpacity={isFilled ? 1 : 0.95}
            stroke={showBorders ? borderColor : "none"}
            strokeWidth={showBorders ? 0.7 : 0}
            strokeLinejoin="round"
            style={paintMode ? { cursor: "crosshair" } : undefined}
            onPointerDown={
              paintMode
                ? (event) => {
                    event.stopPropagation();
                    onTerritoryClick?.(el.id, feature.id, event.altKey);
                  }
                : undefined
            }
          >
            <title>{feature.name}</title>
          </path>
        );
      })}
      {showNames &&
        source.features.map((feature) => {
          if (hidden.has(feature.id)) return null;
          if (feature.area < areaThreshold) return null;
          return (
            <text
              key={`label-${feature.id}`}
              x={feature.cx}
              y={feature.cy}
              textAnchor="middle"
              fontSize={labelSize}
              fill="#2b3a4d"
              fontFamily="Manrope, sans-serif"
              fontWeight="600"
              pointerEvents="none"
              style={{ paintOrder: "stroke", stroke: "#ffffff", strokeWidth: labelSize / 4, strokeOpacity: 0.65 }}
            >
              {feature.name}
            </text>
          );
        })}
    </g>
  );
}