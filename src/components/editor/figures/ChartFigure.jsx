import { CHART_KINDS, SERIES_COLORS, formatNumber, normalizeChart, parseNumber, percentShares } from "@/lib/editor/dataModel";

const DEFAULTS = {
  legend: true,
  grid: true,
  showValues: false,
  decimals: 1,
  unit: "",
  ticks: 5,
  zero: true,
  animate: false,
  bins: 8,
  innerRadius: 0.58,
  fontScale: 1,
};

const value = (raw) => parseNumber(raw).value;

function niceStep(raw) {
  if (!Number.isFinite(raw) || raw <= 0) return 1;
  const pow = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / pow;
  const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return mult * pow;
}

function wrapLabel(text, max) {
  const raw = String(text ?? "");
  return raw.length > max ? `${raw.slice(0, Math.max(1, max - 1))}…` : raw;
}

export default function ChartFigure({ chart = {}, w, h, style = {} }) {
  const cfg = { ...DEFAULTS, ...chart };
  const kind = CHART_KINDS.some((k) => k.value === cfg.kind) ? cfg.kind : "bar";
  const base = normalizeChart(chart);

  const ink = cfg.textColor || style.textColor || "#0b1b33";
  const axisColor = cfg.axisColor || style.stroke || "#8a97a8";
  const font = cfg.fontFamily || style.fontFamily || "Manrope, sans-serif";
  const fs = Math.max(8, Math.min(15, Math.min(w, h) / 26)) * (Number(cfg.fontScale) || 1);
  const fmt = (v, extra = {}) =>
    formatNumber(v, { decimals: cfg.decimals, unit: cfg.unit, thousandsSep: " ", ...extra });

  const isPie = kind === "pie" || kind === "donut";
  const isRadar = kind === "radar";

  /* Histogramme : les valeurs sont réparties en intervalles numériques. */
  let categories = base.categories;
  let series = base.series;
  if (kind === "histogram") {
    const all = series.flatMap((s) => s.values.map(value)).filter((v) => v !== null);
    if (all.length) {
      const lo = Math.min(...all);
      const hi = Math.max(...all);
      const bins = Math.max(2, Math.min(20, Number(cfg.bins) || 8));
      const step = (hi - lo) / bins || 1;
      categories = Array.from({ length: bins }, (_, i) => `${fmt(lo + i * step)}–${fmt(lo + (i + 1) * step)}`);
      series = series.map((s) => {
        const counts = Array.from({ length: bins }, () => 0);
        s.values.forEach((raw) => {
          const v = value(raw);
          if (v === null) return;
          const index = Math.min(bins - 1, Math.max(0, Math.floor((v - lo) / step)));
          counts[index] += 1;
        });
        return { ...s, values: counts };
      });
    }
  }

  const seriesColor = (i) => series[i]?.color || SERIES_COLORS[i % SERIES_COLORS.length];
  const categoryColor = (i) => SERIES_COLORS[i % SERIES_COLORS.length];
  // Les parts d'un secteur ou d'un anneau ont leurs propres couleurs, réglables.
  const sliceColor = (i) => cfg.sliceColors?.[i] || categoryColor(i);

  const legendItems = isPie
    ? categories.map((label, i) => ({ label, color: sliceColor(i) }))
    : series.map((s, i) => ({ label: s.name || `${series.length > 1 ? "Série" : "Valeur"} ${i + 1}`, color: seriesColor(i) }));
  const showLegend =
    cfg.legend !== false && legendItems.length > 1 && (isPie || series.length > 1 || Boolean(series[0]?.name));

  const pad = {
    top: (cfg.title ? fs * 2 : fs * 0.8) + (cfg.subtitle ? fs * 1.4 : 0) + fs * 0.8,
    right: showLegend ? Math.min(w * 0.36, fs * 11.5) : fs * 1.6,
    bottom: isPie || isRadar ? fs * 1.6 : cfg.xLabel ? fs * 3 : fs * 2.2,
    left: isPie || isRadar ? fs * 1.6 : fs * 3.8,
  };
  const plot = {
    left: pad.left,
    top: pad.top,
    w: Math.max(24, w - pad.left - pad.right),
    h: Math.max(24, h - pad.top - pad.bottom),
  };

  /* ------------------------------- échelles ------------------------------- */

  const stacked = kind === "bar-stacked";
  let dataMax = -Infinity;
  let dataMin = Infinity;
  if (stacked) {
    categories.forEach((_, ci) => {
      let positive = 0;
      let negative = 0;
      series.forEach((s) => {
        const v = value(s.values[ci]) ?? 0;
        if (v >= 0) positive += v;
        else negative += v;
      });
      dataMax = Math.max(dataMax, positive);
      dataMin = Math.min(dataMin, negative);
    });
  } else {
    series.forEach((s) =>
      s.values.forEach((raw) => {
        const v = value(raw);
        if (v === null) return;
        dataMax = Math.max(dataMax, v);
        dataMin = Math.min(dataMin, v);
      }),
    );
  }
  if (!Number.isFinite(dataMax)) dataMax = 1;
  if (!Number.isFinite(dataMin)) dataMin = 0;

  const configuredMax = Number(cfg.max);
  const configuredMin = Number(cfg.min);
  let vMax = Number.isFinite(configuredMax) && cfg.max !== "" ? configuredMax : dataMax;
  let vMin = Number.isFinite(configuredMin) && cfg.min !== "" ? configuredMin : dataMin;
  if (cfg.zero !== false) {
    vMax = Math.max(vMax, 0);
    vMin = Math.min(vMin, 0);
  }
  if (vMax === vMin) vMax = vMin + 1;

  const tickCount = Math.max(2, Math.min(10, Number(cfg.ticks) || 5));
  const ticks = Array.from({ length: tickCount + 1 }, (_, i) => vMin + ((vMax - vMin) * i) / tickCount);
  const yScale = (v) => plot.top + plot.h * (1 - (v - vMin) / (vMax - vMin));
  const xScale = (v) => plot.left + plot.w * ((v - vMin) / (vMax - vMin));
  const band = plot.w / Math.max(categories.length, 1);
  const bandH = plot.h / Math.max(categories.length, 1);
  const reveal = (index) =>
    cfg.animate
      ? { className: "chart-reveal", style: { animationDelay: `${Math.min(index * 70, 700)}ms` } }
      : {};

  /* -------------------------------- axes ---------------------------------- */

  const gridAndTicks = (horizontal) => (
    <g>
      {ticks.map((tick, i) => (
        <g key={`t${i}`}>
          {cfg.grid !== false ? (
            horizontal ? (
              <line x1={xScale(tick)} y1={plot.top} x2={xScale(tick)} y2={plot.top + plot.h} stroke={axisColor} strokeOpacity="0.18" />
            ) : (
              <line x1={plot.left} y1={yScale(tick)} x2={plot.left + plot.w} y2={yScale(tick)} stroke={axisColor} strokeOpacity="0.18" />
            )
          ) : null}
          {horizontal ? (
            <text
              x={xScale(tick)}
              y={plot.top + plot.h + fs * 1.3}
              textAnchor="middle"
              fontSize={fs * 0.78}
              fill={ink}
              fillOpacity="0.62"
              fontFamily={font}
            >
              {fmt(tick)}
            </text>
          ) : (
            <text
              x={plot.left - fs * 0.5}
              y={yScale(tick) + fs * 0.3}
              textAnchor="end"
              fontSize={fs * 0.78}
              fill={ink}
              fillOpacity="0.62"
              fontFamily={font}
            >
              {fmt(tick)}
            </text>
          )}
        </g>
      ))}
      <line x1={plot.left} y1={plot.top} x2={plot.left} y2={plot.top + plot.h} stroke={axisColor} strokeWidth="1.3" />
      <line
        x1={plot.left}
        y1={plot.top + plot.h}
        x2={plot.left + plot.w}
        y2={plot.top + plot.h}
        stroke={axisColor}
        strokeWidth="1.3"
      />
    </g>
  );

  const categoryLabels = (horizontal) =>
    categories.map((label, i) => (
      <text
        key={`c${i}`}
        x={horizontal ? plot.left - fs * 0.6 : plot.left + i * band + band / 2}
        y={horizontal ? plot.top + i * bandH + bandH / 2 + fs * 0.3 : plot.top + plot.h + fs * 1.4}
        textAnchor={horizontal ? "end" : "middle"}
        fontSize={fs * 0.8}
        fill={ink}
        fillOpacity="0.75"
        fontFamily={font}
      >
        {wrapLabel(label, horizontal ? 14 : Math.max(4, Math.floor(band / (fs * 0.55))))}
      </text>
    ));

  /* ------------------------------- barres --------------------------------- */

  const bars = (horizontal) => {
    const out = [];
    const groups = series.length;
    categories.forEach((category, ci) => {
      if (stacked) {
        let positive = 0;
        let negative = 0;
        series.forEach((s, si) => {
          const v = value(s.values[ci]) ?? 0;
          const baseValue = v >= 0 ? positive : negative;
          const start = horizontal ? xScale(baseValue) : yScale(baseValue);
          const end = horizontal ? xScale(baseValue + v) : yScale(baseValue + v);
          const thickness = horizontal ? bandH * 0.6 : band * 0.6;
          const offset = horizontal ? plot.top + ci * bandH + (bandH - thickness) / 2 : plot.left + ci * band + (band - thickness) / 2;
          out.push({
            key: `b${ci}-${si}`,
            x: horizontal ? Math.min(start, end) : offset,
            y: horizontal ? offset : Math.min(start, end),
            w: horizontal ? Math.max(1, Math.abs(end - start)) : thickness,
            h: horizontal ? thickness : Math.max(1, Math.abs(end - start)),
            color: seriesColor(si),
            label: `${category} · ${s.name || "Valeur"} : ${fmt(v)}`,
            value: v,
            ci,
            si,
          });
          if (v >= 0) positive += v;
          else negative += v;
        });
      } else {
        const thickness = groups > 1 ? (band * 0.74) / groups : band * 0.58;
        series.forEach((s, si) => {
          const v = value(s.values[ci]) ?? 0;
          const zero = horizontal ? xScale(0) : yScale(0);
          const end = horizontal ? xScale(v) : yScale(v);
          const offset =
            groups > 1
              ? horizontal
                ? plot.top + ci * bandH + bandH * 0.13 + si * thickness
                : plot.left + ci * band + band * 0.13 + si * thickness
              : horizontal
                ? plot.top + ci * bandH + (bandH - thickness) / 2
                : plot.left + ci * band + (band - thickness) / 2;
          out.push({
            key: `b${ci}-${si}`,
            x: horizontal ? Math.min(zero, end) : offset,
            y: horizontal ? offset : Math.min(zero, end),
            w: horizontal ? Math.max(1, Math.abs(end - zero)) : thickness,
            h: horizontal ? thickness : Math.max(1, Math.abs(end - zero)),
            color: seriesColor(si),
            label: `${category} · ${s.name || "Valeur"} : ${fmt(v)}`,
            value: v,
            ci,
            si,
          });
        });
      }
    });
    return out;
  };

  const renderBars = (horizontal) => {
    const rects = bars(horizontal);
    return (
      <g>
        {gridAndTicks(horizontal)}
        {categoryLabels(horizontal)}
        {rects.map((bar) => (
          <g key={bar.key} {...reveal(bar.ci + bar.si * 0.2)}>
            <rect x={bar.x} y={bar.y} width={bar.w} height={bar.h} rx={2} fill={bar.color}>
              <title>{bar.label}</title>
            </rect>
            {cfg.showValues ? (
              <text
                x={horizontal ? bar.x + bar.w + fs * 0.4 : bar.x + bar.w / 2}
                y={horizontal ? bar.y + bar.h / 2 + fs * 0.3 : bar.y - fs * 0.35}
                textAnchor={horizontal ? "start" : "middle"}
                fontSize={fs * 0.74}
                fill={ink}
                fillOpacity="0.8"
                fontFamily={font}
              >
                {fmt(bar.value)}
              </text>
            ) : null}
          </g>
        ))}
      </g>
    );
  };

  /* --------------------------- courbes et aires --------------------------- */

  const renderLines = (withArea) => {
    const xAt = (ci) => (categories.length > 1 ? plot.left + (plot.w * ci) / (categories.length - 1) : plot.left + plot.w / 2);
    const baseY = yScale(Math.max(vMin, Math.min(0, vMax)));
    return (
      <g>
        {gridAndTicks(false)}
        {categoryLabels(false)}
        {series.map((s, si) => {
          const points = [];
          s.values.forEach((raw, ci) => {
            const v = value(raw);
            if (v === null) {
              points.push(null);
              return;
            }
            points.push({ x: xAt(ci), y: yScale(v), v, ci });
          });
          const segments = [];
          let current = [];
          points.forEach((p) => {
            if (p) current.push(p);
            else if (current.length) {
              segments.push(current);
              current = [];
            }
          });
          if (current.length) segments.push(current);
          return (
            <g key={`s${si}`} {...reveal(si)}>
              {withArea
                ? segments.map((segment, i) => (
                    <path
                      key={`a${i}`}
                      d={`M${segment[0].x} ${baseY}${segment.map((p) => `L${p.x} ${p.y}`).join("")}L${segment[segment.length - 1].x} ${baseY}Z`}
                      fill={seriesColor(si)}
                      fillOpacity="0.18"
                    />
                  ))
                : null}
              {segments.map((segment, i) => (
                <polyline
                  key={`l${i}`}
                  points={segment.map((p) => `${p.x},${p.y}`).join(" ")}
                  fill="none"
                  stroke={seriesColor(si)}
                  strokeWidth={Math.max(2, fs * 0.22)}
                  strokeLinejoin="round"
                  strokeLinecap="round"
                />
              ))}
              {points.filter(Boolean).map((p) => (
                <g key={`p${p.ci}`}>
                  <circle cx={p.x} cy={p.y} r={Math.max(2.4, fs * 0.3)} fill="#ffffff" stroke={seriesColor(si)} strokeWidth={2}>
                    <title>{`${categories[p.ci]} · ${s.name || "Valeur"} : ${fmt(p.v)}`}</title>
                  </circle>
                  {cfg.showValues ? (
                    <text
                      x={p.x}
                      y={p.y - fs * 0.7}
                      textAnchor="middle"
                      fontSize={fs * 0.72}
                      fill={ink}
                      fillOpacity="0.8"
                      fontFamily={font}
                    >
                      {fmt(p.v)}
                    </text>
                  ) : null}
                </g>
              ))}
            </g>
          );
        })}
      </g>
    );
  };

  /* -------------------------------- nuage --------------------------------- */

  const renderScatter = () => {
    const xValues = categories.map((c, i) => value(c) ?? i);
    return (
      <g>
        {gridAndTicks(false)}
        {series.map((s, si) => (
          <g key={`sc${si}`} {...reveal(si)}>
            {s.values.map((raw, ci) => {
              const v = value(raw);
              if (v === null) return null;
              const cx = plot.left + (plot.w * (xValues[ci] - Math.min(...xValues))) / Math.max(1, Math.max(...xValues) - Math.min(...xValues));
              return (
                <circle key={ci} cx={cx} cy={yScale(v)} r={Math.max(3, fs * 0.4)} fill={seriesColor(si)} fillOpacity="0.85">
                  <title>{`${categories[ci]} · ${s.name || "Valeur"} : ${fmt(v)}`}</title>
                </circle>
              );
            })}
          </g>
        ))}
      </g>
    );
  };

  /* -------------------------------- radar --------------------------------- */

  const renderRadar = () => {
    const count = categories.length;
    if (count < 3) {
      return (
        <text x={w / 2} y={h / 2} textAnchor="middle" fontSize={fs} fill={ink} fillOpacity="0.6" fontFamily={font}>
          Un radar demande au moins trois catégories.
        </text>
      );
    }
    const cx = plot.left + plot.w / 2;
    const cy = plot.top + plot.h / 2;
    const radius = Math.min(plot.w, plot.h) / 2 - fs * 0.6;
    const angle = (i) => -Math.PI / 2 + (i * Math.PI * 2) / count;
    const point = (i, ratio) => ({ x: cx + Math.cos(angle(i)) * radius * ratio, y: cy + Math.sin(angle(i)) * radius * ratio });
    return (
      <g>
        {[0.25, 0.5, 0.75, 1].map((ratio) => (
          <polygon
            key={ratio}
            points={categories.map((_, i) => Object.values(point(i, ratio)).join(",")).join(" ")}
            fill="none"
            stroke={axisColor}
            strokeOpacity="0.22"
          />
        ))}
        {categories.map((label, i) => {
          const edge = point(i, 1);
          const text = point(i, 1.12);
          return (
            <g key={`ax${i}`}>
              <line x1={cx} y1={cy} x2={edge.x} y2={edge.y} stroke={axisColor} strokeOpacity="0.2" />
              <text
                x={text.x}
                y={text.y}
                textAnchor={Math.abs(text.x - cx) < 4 ? "middle" : text.x > cx ? "start" : "end"}
                fontSize={fs * 0.76}
                fill={ink}
                fillOpacity="0.75"
                fontFamily={font}
              >
                {wrapLabel(label, 12)}
              </text>
            </g>
          );
        })}
        {series.map((s, si) => {
          const ratio = (raw) => {
            const v = value(raw) ?? 0;
            return Math.max(0, Math.min(1, (v - Math.min(0, vMin)) / (vMax - Math.min(0, vMin) || 1)));
          };
          return (
            <g key={`r${si}`} {...reveal(si)}>
              <polygon
                points={categories.map((_, i) => Object.values(point(i, ratio(s.values[i]))).join(",")).join(" ")}
                fill={seriesColor(si)}
                fillOpacity="0.16"
                stroke={seriesColor(si)}
                strokeWidth={Math.max(1.6, fs * 0.18)}
              />
              {categories.map((category, i) => {
                const p = point(i, ratio(s.values[i]));
                return (
                  <circle key={i} cx={p.x} cy={p.y} r={Math.max(2, fs * 0.26)} fill={seriesColor(si)}>
                    <title>{`${category} · ${s.name || "Valeur"} : ${fmt(value(s.values[i]))}`}</title>
                  </circle>
                );
              })}
            </g>
          );
        })}
      </g>
    );
  };

  /* ---------------------------- secteurs / anneaux ------------------------- */

  const renderPie = () => {
    const first = series[0];
    if (!first) return null;
    const values = categories.map((_, i) => Math.abs(value(first.values[i]) ?? 0));
    const total = values.reduce((a, b) => a + b, 0);
    if (!(total > 0)) {
      return (
        <text x={w / 2} y={h / 2} textAnchor="middle" fontSize={fs} fill={ink} fillOpacity="0.6" fontFamily={font}>
          Saisissez au moins une valeur positive pour afficher les proportions.
        </text>
      );
    }
    // Parts arrondies dont la somme vaut exactement 100 %.
    const shares = percentShares(values, 1);
    const cx = plot.left + plot.w / 2;
    const cy = plot.top + plot.h / 2;
    const radius = Math.min(plot.w, plot.h) / 2 - fs * 0.4;
    const inner = kind === "donut" ? radius * Math.min(0.85, Math.max(0.2, Number(cfg.innerRadius) || 0.58)) : 0;
    let start = -Math.PI / 2;
    return (
      <g>
        {values.map((v, i) => {
          const share = shares[i];
          const sweep = (share / 100) * Math.PI * 2;
          const end = start + sweep;
          const large = sweep > Math.PI ? 1 : 0;
          const p1 = { x: cx + Math.cos(start) * radius, y: cy + Math.sin(start) * radius };
          const p2 = { x: cx + Math.cos(end) * radius, y: cy + Math.sin(end) * radius };
          const path =
            inner > 0
              ? `M${cx + Math.cos(start) * inner} ${cy + Math.sin(start) * inner}L${p1.x} ${p1.y}A${radius} ${radius} 0 ${large} 1 ${p2.x} ${p2.y}L${cx + Math.cos(end) * inner} ${cy + Math.sin(end) * inner}A${inner} ${inner} 0 ${large} 0 ${cx + Math.cos(start) * inner} ${cy + Math.sin(start) * inner}Z`
              : `M${cx} ${cy}L${p1.x} ${p1.y}A${radius} ${radius} 0 ${large} 1 ${p2.x} ${p2.y}Z`;
          start = end;
          return (
            <g key={`sl${i}`} {...reveal(i)}>
              <path d={path} fill={sliceColor(i)} stroke="#ffffff" strokeWidth={Math.max(1.5, fs * 0.14)}>
                <title>
                  {cfg.percentMode
                    ? `${categories[i]} : ${formatNumber(share, { decimals: 1 })} %`
                    : `${categories[i]} : ${fmt(v)} (${formatNumber(share, { decimals: 1 })} %)`}
                </title>
              </path>
              {cfg.showValues && share >= 4 ? (
                <text
                  x={cx + Math.cos((start + end) / 2) * (inner > 0 ? (radius + inner) / 2 : radius * 0.65)}
                  y={cy + Math.sin((start + end) / 2) * (inner > 0 ? (radius + inner) / 2 : radius * 0.65)}
                  textAnchor="middle"
                  dominantBaseline="central"
                  fontSize={fs * 0.78}
                  fontWeight="700"
                  fill="#ffffff"
                  fontFamily={font}
                >
                  {formatNumber(share, { decimals: share % 1 ? 1 : 0 })} %
                </text>
              ) : null}
            </g>
          );
        })}
        {kind === "donut" && cfg.centerLabel ? (
          <text
            x={cx}
            y={cy}
            textAnchor="middle"
            dominantBaseline="central"
            fontSize={fs * 1.1}
            fontWeight="800"
            fill={ink}
            fontFamily={font}
          >
            {cfg.centerLabel}
          </text>
        ) : null}
      </g>
    );
  };

  /* -------------------------------- légende -------------------------------- */

  const legend = showLegend ? (
    <g>
      {legendItems.slice(0, 12).map((item, i) => (
        <g key={`lg${i}`} transform={`translate(${w - pad.right + fs * 0.8} ${plot.top + i * fs * 1.55})`}>
          <rect width={fs * 0.8} height={fs * 0.8} rx={2} fill={item.color} />
          <text x={fs * 1.15} y={fs * 0.72} fontSize={fs * 0.78} fill={ink} fillOpacity="0.85" fontFamily={font}>
            {wrapLabel(item.label, 18)}
          </text>
        </g>
      ))}
    </g>
  ) : null;

  let body = null;
  if (isPie) body = renderPie();
  else if (isRadar) body = renderRadar();
  else if (kind === "line") body = renderLines(false);
  else if (kind === "area") body = renderLines(true);
  else if (kind === "scatter") body = renderScatter();
  else body = renderBars(kind === "bar-h");

  const hasData = categories.length > 0 && series.some((s) => s.values.length);

  return (
    <g>
      {cfg.title ? (
        <text x={w / 2} y={fs * 1.7} textAnchor="middle" fontSize={fs * 1.2} fontWeight="800" fill={ink} fontFamily={font}>
          {cfg.title}
        </text>
      ) : null}
      {cfg.subtitle ? (
        <text
          x={w / 2}
          y={fs * 1.7 + fs * 1.3}
          textAnchor="middle"
          fontSize={fs * 0.84}
          fill={ink}
          fillOpacity="0.62"
          fontFamily={font}
        >
          {cfg.subtitle}
        </text>
      ) : null}
      {hasData ? body : (
        <text x={w / 2} y={h / 2} textAnchor="middle" fontSize={fs} fill={ink} fillOpacity="0.55" fontFamily={font}>
          Saisissez des données pour afficher le graphique.
        </text>
      )}
      {legend}
      {!isPie && !isRadar && cfg.xLabel ? (
        <text
          x={plot.left + plot.w / 2}
          y={h - fs * 0.5}
          textAnchor="middle"
          fontSize={fs * 0.8}
          fill={ink}
          fillOpacity="0.65"
          fontFamily={font}
        >
          {cfg.xLabel}
        </text>
      ) : null}
      {!isPie && !isRadar && cfg.yLabel ? (
        <text
          x={fs * 0.9}
          y={plot.top + plot.h / 2}
          transform={`rotate(-90 ${fs * 0.9} ${plot.top + plot.h / 2})`}
          textAnchor="middle"
          fontSize={fs * 0.8}
          fill={ink}
          fillOpacity="0.65"
          fontFamily={font}
        >
          {cfg.yLabel}
        </text>
      ) : null}
    </g>
  );
}