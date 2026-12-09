import NewScienceFigure from "./NewScienceFigure";
import { useEffect, useState } from "react";
import { SIM_BY_KIND, computeSimulation } from "@/lib/editor/simulations";

const fmt = (value, decimals = 2, unit = "") => {
  if (value === null || value === undefined || !Number.isFinite(Number(value))) return "—";
  const rounded = Math.round(Number(value) * 10 ** decimals) / 10 ** decimals;
  return `${String(rounded).replace(".", ",")}${unit ? ` ${unit}` : ""}`;
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

function Arrow({ x1, y1, x2, y2, color, width = 2, head = 9 }) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const p1 = { x: x2 - ux * head + uy * head * 0.45, y: y2 - uy * head - ux * head * 0.45 };
  const p2 = { x: x2 - ux * head - uy * head * 0.45, y: y2 - uy * head + ux * head * 0.45 };
  return (
    <g>
      <line x1={x1} y1={y1} x2={x2 - ux * head * 0.7} y2={y2 - uy * head * 0.7} stroke={color} strokeWidth={width} strokeLinecap="round" />
      <polygon points={`${x2},${y2} ${p1.x},${p1.y} ${p2.x},${p2.y}`} fill={color} />
    </g>
  );
}

function Caption({ x, y, lines, fs, color, font }) {
  return (
    <g>
      {lines.map((line, index) => (
        <text key={index} x={x} y={y + index * fs * 1.45} fontSize={fs} fill={color} fillOpacity="0.8" fontFamily={font}>
          {line}
        </text>
      ))}
    </g>
  );
}

/* --------------------------------- lentille -------------------------------- */

function LensView({ sim, w, h, fs, ink, accent, font }) {
  const result = computeSimulation(sim);
  const axisY = h * 0.46;
  const lensX = w / 2;
  const maxAbs = Math.max(result.d || 1, Math.abs(result.v || 0), Math.abs(result.f || 0), 1) * 1.2;
  const unit = Math.max(.001,Math.min((w / 2 - 26) / maxAbs, (h*.37)/Math.max(result.h||1,Math.abs(result.imageHeight||0),1)));
  const objX = lensX - (result.d || 0) * unit;
  const objH = (result.h || 1) * unit;
  const imageX = result.v === null ? null : lensX + result.v * unit;
  const imageH = result.imageHeight === null ? 0 : result.imageHeight * unit;
  const focal = result.f * unit;

  const tipY = axisY - objH;
  const focusPoint = { x: lensX + focal, y: axisY };
  const rayColor = accent;

  // Dimensions indépendantes : la longueur de l'axe, l'ouverture de la lentille,
  // l'épaisseur des traits et la hauteur des repères focaux se règlent seules.
  const axisRatio = clamp(Number(sim.axisLength) || 1, 0.3, 1.8);
  const halfAxis = Math.max(24, (w / 2 - 6) * axisRatio);
  const axisStart = lensX - halfAxis;
  const axisEnd = lensX + halfAxis;
  const aperture = clamp(Number(sim.aperture) || 1, 0.2, 2.4);
  const lensHalf = Math.min(h * 0.3, 58) * aperture;
  const lensTop = axisY - lensHalf;
  const lensBottom = axisY + lensHalf;
  const rayWidth = clamp(Number(sim.rayThickness) || 1.4, 0.5, 6);
  const tickHalf = Math.max(0, Number(sim.focalTick ?? 14)) / 2;
  const raysOn = sim.showRays !== false;
  const showRay = (index) => raysOn && sim[`showRay${index}`] !== false;
  const hasHeight = Math.abs(axisY - tipY) > 0.5;

  // Rayon 1 : parallèle à l'axe, puis émergent par le foyer image F′.
  const emergentParallel = () => {
    if (Math.abs(focal) < 1e-6) return { x: axisEnd, y: tipY };
    let dx = focusPoint.x - lensX;
    let dy = axisY - tipY;
    if (dx < 0) {
      dx = -dx;
      dy = -dy;
    }
    return { x: axisEnd, y: tipY + (dy / Math.max(dx, 1e-6)) * (axisEnd - lensX) };
  };

  // Rayon 2 : par le centre optique, non dévié.
  const throughCenter = () => {
    const dx = lensX - objX;
    if (Math.abs(dx) < 1e-6) return null;
    const slope = (axisY - tipY) / dx;
    return { x: axisEnd, y: tipY + slope * (axisEnd - objX) };
  };

  // Rayon 3 : par le foyer objet F, puis émergent parallèle à l'axe optique.
  const throughFocus = () => {
    if (Math.abs(focal) < 1e-6) return null;
    const fx = lensX - focal;
    const dx = fx - objX;
    if (Math.abs(dx) < 1e-6) return null;
    const t = (lensX - objX) / dx;
    const yLens = tipY + t * (axisY - tipY);
    return { yLens, end: { x: axisEnd, y: yLens } };
  };

  const emergent = emergentParallel();
  const central = throughCenter();
  const third = throughFocus();
  const validLens = result.f !== 0 && result.d > 1e-9;
  const within = y => y>=lensTop && y<=lensBottom;

  return (
    <g>
      <line x1={axisStart} y1={axisY} x2={axisEnd} y2={axisY} stroke={ink} strokeOpacity="0.5" strokeWidth={1.2} />
      <text x={Math.max(6, axisStart + 4)} y={axisY - 6} fontSize={fs * 0.75} fill={ink} fillOpacity="0.55" fontFamily={font}>
        axe optique
      </text>

      {!validLens ? null : result.f > 0 ? (
        <g>
          <path d={`M${lensX} ${lensTop} Q${lensX + 12} ${axisY} ${lensX} ${lensBottom}`} fill="none" stroke={ink} strokeWidth={2.2} />
          <path d={`M${lensX} ${lensTop} Q${lensX - 12} ${axisY} ${lensX} ${lensBottom}`} fill="none" stroke={ink} strokeWidth={2.2} />
        </g>
      ) : (
        <g>
          <path d={`M${lensX - 8} ${lensTop} Q${lensX + 3} ${axisY} ${lensX - 8} ${lensBottom}`} fill="none" stroke={ink} strokeWidth={2.2} />
          <path d={`M${lensX + 8} ${lensTop} Q${lensX - 3} ${axisY} ${lensX + 8} ${lensBottom}`} fill="none" stroke={ink} strokeWidth={2.2} />
        </g>
      )}

      {/* foyers */}
      {validLens && [-1, 1].map((sign) => {
        const fx = lensX + sign * focal;
        if (fx < axisStart || fx > axisEnd) return null;
        return (
          <g key={sign}>
            {tickHalf > 0 ? (
              <line x1={fx} y1={axisY - tickHalf} x2={fx} y2={axisY + tickHalf} stroke={ink} strokeOpacity="0.45" strokeWidth={1} />
            ) : null}
            <circle cx={fx} cy={axisY} r={3} fill={ink} />
            <text x={fx} y={axisY + fs * 1.4} textAnchor="middle" fontSize={fs * 0.8} fill={ink} fillOpacity="0.8" fontFamily={font}>
              {sign > 0 ? "F′" : "F"}
            </text>
          </g>
        );
      })}

      {/* objet */}
      <Arrow x1={objX} y1={axisY} x2={objX} y2={tipY} color="#FB923C" width={2.6} head={9} />
      <text x={objX} y={axisY + fs * 1.4} textAnchor="middle" fontSize={fs * 0.8} fill={ink} fillOpacity="0.8" fontFamily={font}>
        A
      </text>

      {/* trois rayons principaux, affichables séparément */}
      {validLens && raysOn && hasHeight ? (
        <g>
          {showRay(1) && within(tipY) ? (
            <>
              <line x1={objX} y1={tipY} x2={lensX} y2={tipY} stroke={rayColor} strokeOpacity="0.8" strokeWidth={rayWidth} />
              <line x1={lensX} y1={tipY} x2={emergent.x} y2={emergent.y} stroke={rayColor} strokeOpacity="0.8" strokeWidth={rayWidth} />
            </>
          ) : null}
          {showRay(2) && central ? (
            <line x1={objX} y1={tipY} x2={central.x} y2={central.y} stroke={rayColor} strokeOpacity="0.62" strokeWidth={rayWidth} />
          ) : null}
          {showRay(3) && third && within(third.yLens) ? (
            <>
              <line x1={objX} y1={tipY} x2={lensX} y2={third.yLens} stroke={rayColor} strokeOpacity="0.7" strokeWidth={rayWidth} />
              <line x1={lensX} y1={third.yLens} x2={third.end.x} y2={third.end.y} stroke={rayColor} strokeOpacity="0.7" strokeWidth={rayWidth} />
            </>
          ) : null}
        </g>
      ) : null}

      {validLens && !result.real && imageX!==null && raysOn && <>
        {showRay(1)&&within(tipY)&&<line x1={lensX} y1={tipY} x2={imageX} y2={axisY-imageH} stroke={rayColor} strokeDasharray="5 4" strokeWidth={rayWidth}/>}
        {showRay(2)&&central&&<line x1={lensX} y1={axisY} x2={imageX} y2={axisY-imageH} stroke={rayColor} strokeDasharray="5 4" strokeWidth={rayWidth}/>}
        {showRay(3)&&third&&within(third.yLens)&&<line x1={lensX} y1={third.yLens} x2={imageX} y2={axisY-imageH} stroke={rayColor} strokeDasharray="5 4" strokeWidth={rayWidth}/>}
      </>}
      {/* image */}
      {imageX !== null && Math.abs(imageH) > 0.5 && imageX > axisStart && imageX < axisEnd ? (
        <g>
          <Arrow
            x1={imageX}
            y1={axisY}
            x2={imageX}
            y2={axisY - imageH}
            color={result.real ? "#28C98B" : "#8B5CF6"}
            width={2.6}
            head={9}
          />
          <text x={imageX} y={axisY + fs * 1.4} textAnchor="middle" fontSize={fs * 0.8} fill={ink} fillOpacity="0.8" fontFamily={font}>
            A′
          </text>
        </g>
      ) : null}

      {result.warnings.length ? (
        <text x={8} y={h * 0.14} fontSize={fs * 0.85} fill="#B33A1E" fontFamily={font}>
          {result.warnings[0]}
        </text>
      ) : null}
    </g>
  );
}

/* -------------------------------- mouvement -------------------------------- */

function PlayIcon({ playing }) {
  return playing ? (
    <g>
      <rect x={-3} y={-5} width={2.6} height={10} fill="currentColor" />
      <rect x={1.4} y={-5} width={2.6} height={10} fill="currentColor" />
    </g>
  ) : (
    <polygon points="-3,-6 5,0 -3,6" fill="currentColor" />
  );
}

function MotionView({ sim, w, h, fs, ink, accent, font, time, playing, onToggle, onReset }) {
  const duration = Math.max(0.1, Number(sim.duration) || 5);
  const currentTime = clamp(Number(time) || 0, 0, duration);
  const result = computeSimulation({ ...sim, t: currentTime });
  const trackY = h * 0.62;
  const pad = 34;
  const xs = result.samples.map((s) => s.x);
  let minX = Math.min(0, ...xs);
  let maxX = Math.max(0, ...xs);
  if (maxX - minX < 1e-6) {
    minX -= 1;
    maxX += 1;
  }
  const span = maxX - minX;
  const unit = (w - pad * 2) / (span * 1.08);
  const originX = pad + (0 - minX) * unit + (w - pad * 2 - span * unit) / 2;
  const toX = (x) => originX + x * unit;

  const step = Math.max(0.5, Math.round((span / 8) * 2) / 2);
  const ticks = [];
  for (let value = Math.ceil(minX / step) * step; value <= maxX; value += step) {
    ticks.push(
      <g key={value}>
        <line x1={toX(value)} y1={trackY - 5} x2={toX(value)} y2={trackY + 5} stroke={ink} strokeOpacity="0.5" />
        <text x={toX(value)} y={trackY + fs * 1.7} textAnchor="middle" fontSize={fs * 0.72} fill={ink} fillOpacity="0.6" fontFamily={font}>
          {fmt(value, 1)}
        </text>
      </g>,
    );
  }

  const ballX = toX(result.x);
  const velocityLength = clamp(Math.abs(result.v) * 8, 0, w * 0.3);
  const accelLength = clamp(Math.abs(result.a) * 6, 0, w * 0.24);

  return (
    <g>
      <line x1={pad - 8} y1={trackY} x2={w - pad + 8} y2={trackY} stroke={ink} strokeOpacity="0.6" strokeWidth={1.6} />
      {ticks}

      {sim.showTrail !== false
        ? result.samples
            .filter((sample) => sample.t <= currentTime + 1e-6)
            .map((sample, index) => (
              <circle key={index} cx={toX(sample.x)} cy={trackY} r={1.8} fill={accent} fillOpacity="0.35" />
            ))
        : null}

      <circle cx={ballX} cy={trackY - 9} r={9} fill={accent} fillOpacity="0.18" stroke={accent} strokeWidth={2} />

      {sim.showVectors !== false && Math.abs(result.v) > 1e-6 ? (
        <g>
          <Arrow
            x1={ballX}
            y1={trackY - 9}
            x2={ballX + (result.v > 0 ? velocityLength : -velocityLength)}
            y2={trackY - 9}
            color="#28C98B"
            width={2.2}
            head={8}
          />
          <text
            x={ballX + (result.v > 0 ? velocityLength : -velocityLength) + (result.v > 0 ? 4 : -4)}
            y={trackY - 13}
            textAnchor={result.v > 0 ? "start" : "end"}
            fontSize={fs * 0.75}
            fill="#1E7A55"
            fontFamily={font}
          >
            v
          </text>
        </g>
      ) : null}

      {sim.showVectors !== false && Math.abs(result.a) > 1e-6 ? (
        <g>
          <Arrow
            x1={ballX}
            y1={trackY + 22}
            x2={ballX + (result.a > 0 ? accelLength : -accelLength)}
            y2={trackY + 22}
            color="#8B5CF6"
            width={2.2}
            head={8}
          />
          <text
            x={ballX + (result.a > 0 ? accelLength : -accelLength) + (result.a > 0 ? 4 : -4)}
            y={trackY + 26}
            textAnchor={result.a > 0 ? "start" : "end"}
            fontSize={fs * 0.75}
            fill="#6D3FCF"
            fontFamily={font}
          >
            a
          </text>
        </g>
      ) : null}

      <g transform={`translate(${w - 74} 10)`} color={ink}>
        <g
          role="button"
          style={{ cursor: "pointer" }}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onToggle(currentTime >= duration);
          }}
        >
          <rect width={28} height={22} rx={5} fill={ink} fillOpacity="0.08" />
          <g transform="translate(14 11)">
            <PlayIcon playing={playing} />
          </g>
        </g>
        <g
          role="button"
          style={{ cursor: "pointer" }}
          onPointerDown={(event) => event.stopPropagation()}
          onClick={(event) => {
            event.stopPropagation();
            onReset();
          }}
        >
          <rect x={34} width={28} height={22} rx={5} fill={ink} fillOpacity="0.08" />
          <text x={48} y={15} textAnchor="middle" fontSize={11} fill={ink} fontFamily={font}>
            ⟲
          </text>
        </g>
      </g>
    </g>
  );
}

/* --------------------------------- circuit --------------------------------- */

function Resistor({ x, y, vertical = false, label, color, fs, font }) {
  const wBox = vertical ? 14 : 30;
  const hBox = vertical ? 30 : 14;
  return (
    <g>
      <rect
        x={x - wBox / 2}
        y={y - hBox / 2}
        width={wBox}
        height={hBox}
        rx={2}
        fill="#ffffff"
        stroke={color}
        strokeWidth={1.8}
      />
      <text
        x={x}
        y={vertical ? y + 4 : y - hBox / 2 - 5}
        textAnchor="middle"
        fontSize={fs * 0.8}
        fontWeight="700"
        fill={color}
        fontFamily={font}
      >
        {label}
      </text>
    </g>
  );
}

function CircuitView({ sim, w, h, fs, ink, accent, font }) {
  const result = computeSimulation(sim);
  const left = w * 0.14;
  const right = w * 0.86;
  const top = h * 0.3;
  const bottom = h * 0.74;
  const color = ink;
  const parallel = result.mode === "parallel";

  return (
    <g>
      {/* boucle */}
      <path
        d={`M${left} ${top} L${left} ${bottom} L${right} ${bottom} L${right} ${top} Z`}
        fill="none"
        stroke={color}
        strokeWidth={1.8}
      />

      {/* générateur (côté gauche) */}
      <g>
        <line x1={left - 9} y1={(top + bottom) / 2 - 14} x2={left + 9} y2={(top + bottom) / 2 - 14} stroke={color} strokeWidth={3} />
        <line x1={left - 5} y1={(top + bottom) / 2 + 10} x2={left + 5} y2={(top + bottom) / 2 + 10} stroke={color} strokeWidth={2} />
        <text x={left - 14} y={(top + bottom) / 2 - 10} textAnchor="end" fontSize={fs * 0.8} fill={color} fontFamily={font}>
          +
        </text>
        <text x={left + 14} y={(top + bottom) / 2 + 14} fontSize={fs * 0.8} fill={color} fontFamily={font}>
          E = {fmt(result.emf, 1, "V")}
        </text>
      </g>

      {/* interrupteur (en haut à gauche) */}
      <g>
        <circle cx={w * 0.3} cy={top} r={3.4} fill="#ffffff" stroke={color} strokeWidth={1.6} />
        <circle cx={w * 0.38} cy={top} r={3.4} fill="#ffffff" stroke={color} strokeWidth={1.6} />
        {result.closed ? (
          <line x1={w * 0.3} y1={top} x2={w * 0.38} y2={top} stroke={color} strokeWidth={2} />
        ) : (
          <line x1={w * 0.3} y1={top} x2={w * 0.375} y2={top - 16} stroke={color} strokeWidth={2} />
        )}
        <text x={w * 0.34} y={top - 20} textAnchor="middle" fontSize={fs * 0.72} fill={color} fillOpacity="0.7" fontFamily={font}>
          {result.closed ? "fermé" : "ouvert"}
        </text>
      </g>

      {parallel ? (
        <g>
          <line x1={w * 0.56} y1={top} x2={w * 0.68} y2={top} stroke={color} strokeWidth={1.8} />
          <line x1={w * 0.68} y1={top} x2={w * 0.68} y2={bottom} stroke={color} strokeWidth={1.8} />
          <Resistor x={w * 0.68} y={(top + bottom) / 2} vertical label="R₁" color={color} fs={fs} font={font} />
          <line x1={w * 0.56} y1={top} x2={w * 0.56} y2={bottom} stroke={color} strokeWidth={1.8} />
          <Resistor x={right} y={(top + bottom) / 2} vertical label="R₂" color={color} fs={fs} font={font} />
          <line x1={w * 0.68} y1={top} x2={right} y2={top} stroke={color} strokeWidth={1.8} />
          <line x1={w * 0.68} y1={bottom} x2={right} y2={bottom} stroke={color} strokeWidth={1.8} />
        </g>
      ) : (
        <g>
          <Resistor x={w * 0.66} y={top} label="R₁" color={color} fs={fs} font={font} />
          <Resistor x={right} y={(top + bottom) / 2} vertical label="R₂" color={color} fs={fs} font={font} />
        </g>
      )}

      {result.current ? (
        <g>
          <Arrow x1={left + 16} y1={top + 16} x2={left + 46} y2={top + 16} color={accent} width={1.8} head={7} />
          <text x={left + 30} y={top + 8} textAnchor="middle" fontSize={fs * 0.75} fill={accent} fontFamily={font}>
            I = {fmt(result.current, 3, "A")}
          </text>
        </g>
      ) : (
        <text x={w / 2} y={top + 40} textAnchor="middle" fontSize={fs * 0.85} fill="#B33A1E" fontFamily={font}>
          I = 0 A
        </text>
      )}

      {result.warnings.length ? (
        <text x={8} y={h * 0.16} fontSize={fs * 0.78} fill="#B33A1E" fontFamily={font}>
          {result.warnings[0]}
        </text>
      ) : null}
    </g>
  );
}

/**
 * Simulation scientifique : lentille mince, mouvement rectiligne ou circuit.
 * Tout est calculé localement à partir des paramètres de l'élément.
 */
export default function SimulationFigure(props) {
  if(["dispersion","fall"].includes(props.el?.sim?.kind)) return <NewScienceFigure sim={props.el.sim} w={props.w} h={props.h}/>;
  return <LegacySimulationFigure {...props}/>;
}
function LegacySimulationFigure({ el, w, h, style = {} }) {
  const sim = el?.sim || {};
  const meta = SIM_BY_KIND[sim.kind] || SIM_BY_KIND.lens;
  // Nom de la configuration affichée, utile quand plusieurs réglages coexistent.
  const configName =
    Array.isArray(el?.simConfigs) && el.simConfigs.length > 1
      ? el.simConfigs.find((config) => config.id === el.activeConfigId)?.name
      : null;
  const duration = Math.max(0.1, Number(sim.duration) || 5);
  const [playing, setPlaying] = useState(false);
  const [time, setTime] = useState(null);
  const currentTime = clamp(time === null ? Number(sim.t) || 0 : time, 0, duration);

  useEffect(() => {
    if (!playing) return undefined;
    let raf = 0;
    let last = typeof performance !== "undefined" ? performance.now() : Date.now();
    const tick = (now) => {
      const delta = Math.max(0, (now - last) / 1000);
      last = now;
      setTime((previous) => {
        const base = previous === null ? Number(sim.t) || 0 : previous;
        return Math.min(duration, base + delta);
      });
      raf = requestAnimationFrame(tick);
    };
    raf = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(raf);
  }, [playing, duration, sim.t]);

  useEffect(() => {
    if (playing && time !== null && time >= duration) setPlaying(false);
  }, [playing, time, duration]);

  useEffect(() => {
    setPlaying(false);
    setTime(null);
  }, [sim.kind]);

  const result = computeSimulation(sim.kind === "motion" ? { ...sim, t: currentTime } : sim);

  const ink = style.stroke && style.stroke !== "transparent" ? style.stroke : "#17243C";
  const accent = style.accent || "#2475ED";
  const font = style.fontFamily || "Inter, sans-serif";
  const fs = clamp(Math.min(w, h) / 34, 8.5, 13.5);
  const infoH = sim.showInfo === false ? 0 : fs * 4.4;

  let caption = [];
  if (sim.kind === "motion") {
    caption = [
      `x = ${fmt(result.x, 2, "m")} · v = ${fmt(result.v, 2, "m/s")} · a = ${fmt(result.a, 2, "m/s²")} · t = ${fmt(result.t, 2, "s")}`,
      `x(t) = x₀ + v₀·t + ½·a·t² ; v(t) = v₀ + a·t`,
    ];
  } else if (sim.kind === "circuit") {
    caption = [
      `I = ${fmt(result.current, 3, "A")} · U₁ = ${fmt(result.u1, 2, "V")} · U₂ = ${fmt(result.u2, 2, "V")} · R éq = ${fmt(result.equivalent, 2, "Ω")}`,
      `U = R·I ; P = E·I = ${fmt(result.power, 2, "W")}`,
    ];
  } else {
    caption = [
      result.ok
        ? `Image à ${fmt(result.v, 1, "cm")} · grandissement ${fmt(result.magnification, 2)} · image ${result.real ? "réelle" : "virtuelle"}, ${result.inverted ? "renversée" : "droite"}`
        : "Image rejetée à l'infini",
      `1/v − 1/u = 1/f ; u = −d ; f = ${fmt(result.f, 1, "cm")}`,
    ];
  }

  return (
    <g>
      <text x={8} y={fs * 1.15} fontSize={fs * 0.82} fontWeight="700" fill={ink} fillOpacity="0.7" fontFamily={font}>
        {configName ? `${meta.short} · ${configName}` : meta.short}
      </text>
      <g transform={`translate(0 ${infoH * 0.35})`}>
        {sim.kind === "motion" ? (
          <MotionView
            sim={sim}
            w={w}
            h={h - infoH}
            fs={fs}
            ink={ink}
            accent={accent}
            font={font}
            time={currentTime}
            playing={playing}
            onToggle={(restart) => {
              if (restart) setTime(0);
              setPlaying((value) => !value);
            }}
            onReset={() => {
              setPlaying(false);
              setTime(0);
            }}
          />
        ) : sim.kind === "circuit" ? (
          <CircuitView sim={sim} w={w} h={h - infoH} fs={fs} ink={ink} accent={accent} font={font} />
        ) : (
          <LensView sim={sim} w={w} h={h - infoH} fs={fs} ink={ink} accent={accent} font={font} />
        )}
      </g>
      {infoH ? (
        <Caption x={8} y={h - infoH + fs * 1.4} lines={caption} fs={fs * 0.86} color={ink} font={font} />
      ) : null}
    </g>
  );
}