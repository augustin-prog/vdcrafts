import { useEffect, useId, useMemo, useState } from "react";
import { buildMapData, loadMap, loadMapFromSource } from "@/lib/editor/maps";
import { territoryLabel } from "@/lib/editor/geoLabels";
import { useGeoLanguage } from "@/lib/i18n/useGeoLanguage";

export default function MapShape({ el, paintMode, territoryMode = "paint", onTerritoryClick }) {
  const rawId = useId();
  const geoLangPref = useGeoLanguage();
  // Réglage propre au support : la carte peut imposer sa langue de noms.
  const mapLang = el.map?.lang;
  const geoLang = mapLang === "fr" || mapLang === "en" ? mapLang : geoLangPref;
  const clipId = `mapclip-${rawId.replace(/[^a-zA-Z0-9_-]/g, "")}`;
  const mapId = el.map?.id || "world";
  const geoSource = el.geoSource;
  const geoKey = geoSource ? JSON.stringify(geoSource) : "";
  const [data, setData] = useState(null);
  const [failed, setFailed] = useState(false);

  const customResult = useMemo(() => {
    if (!el.customGeo) return { data: null, error: false };
    try { return { data: buildMapData(el.customGeo), error: false }; }
    catch { return { data: null, error: true }; }
  }, [el.customGeo]);
  const custom = customResult.data;

  useEffect(() => {
    if (custom || customResult.error) return undefined;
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
  }, [mapId, custom, customResult.error, geoKey]);

  const source = customResult.error ? null : custom || data;
  const unavailable = customResult.error || failed;

  if (!source) {
    return (
      <g data-export-map-state={unavailable ? "error" : "pending"}>
        <rect
          width={el.w}
          height={el.h}
          rx={8}
          fill={unavailable ? "#fdf1e0" : "#f2f6fb"}
          stroke={unavailable ? "#e8863c" : "#dbe3ee"}
          strokeDasharray="6 5"
        />
        <text
          x={el.w / 2}
          y={el.h / 2}
          textAnchor="middle"
          fontSize={Math.max(11, el.w / 45)}
          fill={unavailable ? "#8a5a1a" : "#5f7189"}
          fontFamily="Manrope, sans-serif"
        >
          {customResult.error ? "Fond GeoJSON invalide" : failed ? "Fond de carte indisponible (connexion)" : "Chargement du fond de carte…"}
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

  // Le fond est contenu dans son cadre ; le dessin est ensuite recadré
  // exactement sur le cadre (zone géographique), donc rien ne déborde et aucun
  // pays hors zone n'apparaît dans la marge.
  const scale = Math.min(el.w / source.width, el.h / source.height);
  const offX = (el.w - source.width * scale) / 2;
  const offY = (el.h - source.height * scale) / 2;
  const frameW = source.width * scale;
  const frameH = source.height * scale;
  const fills = el.map?.fills || {};
  const hidden = new Set(el.map?.hidden || []);
  const showBorders = el.map?.showBorders !== false;
  const showNames = Boolean(el.map?.showNames);
  const baseColor = el.map?.baseColor || "#dbe6f2";
  const borderColor = el.map?.borderColor || "#7f95b3";
  const labelSize = source.width / 105;
  const areaThreshold = source.width * source.height * 0.0022;

  return (
    <g clipPath={`url(#${clipId})`}>
      <defs>
        <clipPath id={clipId}>
          <rect x={offX} y={offY} width={frameW} height={frameH} rx={4} />
        </clipPath>
      </defs>
      <g transform={`translate(${offX} ${offY}) scale(${scale})`}>
      {source.features.map((feature) => {
        const gid = feature.gid || feature.id;
        if (hidden.has(gid)) return null;
        const fill = fills[gid] || baseColor;
        const isFilled = Boolean(fills[gid]);
        const label = territoryLabel(feature, geoLang);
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
                    const mode = territoryMode === "hide" ? "hide" : event.altKey ? "erase" : "paint";
                    onTerritoryClick?.(el.id, gid, mode, label);
                  }
                : undefined
            }
          >
            <title>{label}</title>
          </path>
        );
      })}
      {showNames &&
        source.features.map((feature) => {
          if (hidden.has(feature.gid || feature.id)) return null;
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
              {territoryLabel(feature, geoLang)}
            </text>
          );
        })}
      </g>
    </g>
  );
}