import { computeDispersion, computeFall } from "./scienceModels.js";
/**
 * Simulations scientifiques déterministes de VDCrafts.
 * Aucun appel IA : chaque résultat est calculé localement à partir des
 * paramètres, avec les hypothèses et les cas limites documentés.
 */

export const SIM_KINDS = [
 {value:"dispersion",label:"Dispersion lumineuse",labelEn:"Light dispersion",short:"Prisme",formulas:["n(λ) = 1.5 + B/λ²","n₁ sin i = n₂ sin r"],assumptions:["Prisme idéal dans l’air ; indice de Cauchy illustratif, λ en µm."]},
 {value:"fall",label:"Chute avec et sans air",labelEn:"Fall with and without air",short:"Chute",formulas:["F = mg − cv²","v limite = √(mg/c)"],assumptions:["Départ au repos ; g constant ; résistance quadratique ; arrêt au sol."]},
  {
    value: "lens",
    label: "Lentille mince",
    labelEn: "Thin lens",
    short: "Lentille",
    formulas: ["1/v − 1/u = 1/f avec u = −d", "γ = v / u", "h′ = γ · h"],
    assumptions: [
      "Lentille mince, dans l'approximation de Gauss (rayons peu inclinés).",
      "Indice du milieu identique des deux côtés de la lentille.",
      "Distances mesurées en centimètres depuis le centre optique.",
      "Rayon 1 : parallèle à l'axe, émergent par F′. Rayon 2 : par le centre optique, non dévié. Rayon 3 : par le foyer objet F, émergent parallèle à l'axe.",
    ],
  },
  {
    value: "motion",
    label: "Mouvement rectiligne",
    labelEn: "Rectilinear motion",
    short: "Mouvement",
    formulas: ["x(t) = x₀ + v₀·t + ½·a·t²", "v(t) = v₀ + a·t"],
    assumptions: [
      "Mouvement rectiligne uniformément accéléré sur un axe.",
      "Frottements négligés ; accélération constante.",
      "Le temps est exprimé en secondes, les distances en mètres.",
    ],
  },
  {
    value: "circuit",
    label: "Circuit électrique",
    labelEn: "Electric circuit",
    short: "Circuit",
    formulas: ["U = R · I (loi d'Ohm)", "E = (r + R₁ + R₂) · I en série", "P = U · I"],
    assumptions: [
      "Conducteurs et générateur idéaux hormis la résistance interne r.",
      "Régime permanent continu ; résistances constantes.",
      "En parallèle, la tension est identique aux bornes des deux résistances.",
    ],
  },
];

export const SIM_BY_KIND = Object.fromEntries(SIM_KINDS.map((k) => [k.value, k]));

const num = (value, fallback = 0) => {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : fallback;
};

const round = (value, decimals = 2) =>
  Number.isFinite(value) ? Math.round(value * 10 ** decimals) / 10 ** decimals : null;

/* --------------------------------- lentille -------------------------------- */

export function computeLens(params = {}) {
  const f = num(params.focal, 10);
  const d = Math.abs(num(params.distance, 30));
  const h = Math.abs(num(params.height, 6)) || 1;
  const warnings = [];

  if (f === 0) warnings.push("Une focale nulle est invalide pour une lentille mince.");
  if (d <= 1e-9) warnings.push("L'objet est sur la lentille : l'image n'est pas définie.");

  const inv = f === 0 || d <= 1e-9 ? NaN : 1 / f - 1 / d;
  const infinite = Number.isFinite(inv) && Math.abs(inv) < 1e-9;
  if (infinite) warnings.push("L'objet est au foyer objet : l'image est rejetée à l'infini (pas de position finie).");

  const v = Number.isFinite(inv) && !infinite ? 1 / inv : null;
  const magnification = v === null || d <= 1e-9 ? null : -v / d;
  const imageHeight = magnification === null ? null : magnification * h;

  return {
    kind: "lens",
    ok: v !== null && Number.isFinite(v),
    infinite,
    f,
    d,
    h,
    v: v === null ? null : round(v, 2),
    magnification: magnification === null ? null : round(magnification, 3),
    imageHeight: imageHeight === null ? null : round(imageHeight, 2),
    real: v !== null && v > 0,
    inverted: magnification !== null && magnification < 0,
    warnings,
  };
}

/* -------------------------------- mouvement -------------------------------- */

export function computeMotion(params = {}) {
  const x0 = num(params.x0, 0);
  const v0 = num(params.v0, 0);
  const a = num(params.a, 1);
  const duration = Math.max(0.1, num(params.duration, 5));
  const t = Math.min(Math.max(num(params.t, 0), 0), duration);

  const x = x0 + v0 * t + 0.5 * a * t * t;
  const v = v0 + a * t;

  const samples = [];
  const steps = 24;
  for (let i = 0; i <= steps; i += 1) {
    const time = (duration * i) / steps;
    samples.push({
      t: time,
      x: x0 + v0 * time + 0.5 * a * time * time,
      v: v0 + a * time,
    });
  }

  const warnings = [];
  if (a === 0 && v0 === 0) warnings.push("Vitesse et accélération nulles : le mobile reste immobile.");

  return {
    kind: "motion",
    ok: true,
    x0,
    v0,
    a,
    duration,
    t: round(t, 2),
    x: round(x, 3),
    v: round(v, 3),
    samples,
    warnings,
  };
}

/* --------------------------------- circuit --------------------------------- */

export function computeCircuit(params = {}) {
  const emf = num(params.emf, 6);
  const internal = Math.max(0, num(params.internal, 0.5));
  const r1 = Math.max(0, num(params.r1, 10));
  const r2 = Math.max(0, num(params.r2, 15));
  const mode = params.mode === "parallel" ? "parallel" : "series";
  const closed = params.closed !== false;
  const warnings = [];

  if (!closed) {
    return {
      kind: "circuit",
      ok: true,
      closed: false,
      emf,
      internal,
      r1,
      r2,
      mode,
      current: 0,
      u1: 0,
      u2: 0,
      ur: 0,
      equivalent: null,
      power: 0,
      branch1: 0,
      branch2: 0,
      warnings: ["Interrupteur ouvert : le courant est nul dans tout le circuit."],
    };
  }

  let parallel = null;
  let equivalent = 0;
  if (mode === "parallel") {
    parallel = r1 + r2 > 0 ? (r1 * r2) / (r1 + r2) : 0;
    equivalent = internal + parallel;
  } else {
    equivalent = internal + r1 + r2;
  }

  if (equivalent <= 1e-9) {
    warnings.push("Résistance totale nulle : court-circuit, le courant n'est pas calculable.");
    return {
      kind: "circuit",
      ok: false,
      closed: true,
      emf,
      internal,
      r1,
      r2,
      mode,
      current: null,
      u1: 0,
      u2: 0,
      ur: 0,
      equivalent: 0,
      power: null,
      branch1: null,
      branch2: null,
      warnings,
    };
  }

  const current = emf / equivalent;
  let u1;
  let u2;
  let branch1 = current;
  let branch2 = current;

  if (mode === "parallel") {
    u1 = current * parallel;
    u2 = u1;
    if (r1 === 0 && r2 === 0) {
      branch1 = null; branch2 = null;
      warnings.push("Deux branches idéales de résistance nulle : répartition du courant indéterminée.");
    } else {
      branch1 = r1 === 0 ? current : u1 / r1;
      branch2 = r2 === 0 ? current : u2 / r2;
      if(r1===0||r2===0) warnings.push("Une branche de résistance nulle court-circuite l'autre : tension commune nulle.");
    }
  } else {
    u1 = current * r1;
    u2 = current * r2;
  }

  if (emf < 0) warnings.push("Force électromotrice négative : le sens du courant est inversé.");

  return {
    kind: "circuit",
    ok: true,
    closed: true,
    emf,
    internal,
    r1,
    r2,
    mode,
    current: round(current, 4),
    u1: round(u1, 3),
    u2: round(u2, 3),
    ur: round(current * internal, 3),
    equivalent: round(equivalent, 3),
    power: round(emf * current, 3),
    branch1: branch1 === null ? null : round(branch1, 4),
    branch2: branch2 === null ? null : round(branch2, 4),
    warnings,
  };
}

export function computeSimulation(sim = {}) {
  if(sim.kind==="dispersion") return computeDispersion(sim);
  if(sim.kind==="fall") return computeFall(sim);
  if (sim.kind === "motion") return computeMotion(sim);
  if (sim.kind === "circuit") return computeCircuit(sim);
  return computeLens(sim);
}

export const SIM_DEFAULTS = {
 dispersion:{kind:"dispersion",incidence:45,apex:45,dispersion:0.004},
 fall:{kind:"fall",mass:1,drag:0.1,height:50,t:2},
  lens: {
    kind: "lens",
    focal: 10,
    distance: 30,
    height: 6,
    showRays: true,
    showRay1: true,
    showRay2: true,
    showRay3: true,
    // Dimensions indépendantes de la figure (l'axe et les traits ne suivent pas la boîte).
    axisLength: 1,
    aperture: 1,
    rayThickness: 1.4,
    focalTick: 14,
    showInfo: true,
  },
  motion: { kind: "motion", x0: 0, v0: 0, a: 2, duration: 5, t: 0, showTrail: true, showVectors: true },
  circuit: { kind: "circuit", emf: 6, internal: 0.5, r1: 10, r2: 15, mode: "series", closed: true },
};