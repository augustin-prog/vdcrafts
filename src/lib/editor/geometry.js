/**
 * Géométrie dynamique VDCrafts.
 * Les points libres sont la seule donnée déplaçable ; tous les autres points
 * et objets sont recalculés à partir de leurs dépendances, dans l'ordre.
 * Le calcul est déterministe et purement local (aucun appel IA).
 */

export const GEO_UNITS = [
  { value: "cm", label: "cm" },
  { value: "mm", label: "mm" },
  { value: "m", label: "m" },
  { value: "u", label: "unité" },
];

export const GEO_DEFAULTS = {
  xMin: -6,
  xMax: 6,
  yMin: -3.6,
  yMax: 3.6,
  grid: true,
  axes: true,
  graduations: true,
  labels: true,
  coords: false,
  measures: true,
  unit: "cm",
  snap: 0,
  points: [
    { id: "A", name: "A", kind: "free", x: -3, y: -1 },
    { id: "B", name: "B", kind: "free", x: 2, y: 1 },
  ],
  objects: [{ id: "s1", kind: "segment", a: "A", b: "B", measure: true }],
  curves: [],
};

export const GEO_POINT_KINDS = {
  free: "Point libre",
  midpoint: "Milieu",
  intersection: "Intersection",
  polar: "Distance imposée",
  reflect: "Symétrie axiale",
  rotate: "Rotation",
  translate: "Translation",
};

export const GEO_OBJECT_KINDS = {
  segment: "Segment",
  line: "Droite",
  ray: "Demi-droite",
  vector: "Vecteur",
  circle: "Cercle",
  polygon: "Polygone",
  arc: "Arc",
  parallel: "Parallèle",
  perpendicular: "Perpendiculaire",
  protractor: "Rapporteur",
  angle: "Angle",
};

const dist = (a, b) => Math.hypot(b.x - a.x, b.y - a.y);
const EPS = 1e-9;

export function pointName(points, id) {
  return points.find((p) => p.id === id)?.name || id;
}

/** Décrit une dépendance en clair, pour le panneau de propriétés. */
export function describePoint(point, points) {
  if (!point) return "";
  switch (point.kind) {
    case "midpoint":
      return `Milieu de ${pointName(points, point.a)} et ${pointName(points, point.b)}`;
    case "intersection":
      return `Intersection ${Number(point.index || 0) + 1}`;
    case "polar":
      return `À ${point.distance ?? 0} de ${pointName(points, point.of)}`;
    case "reflect":
      return `Symétrique de ${pointName(points, point.of)}`;
    case "rotate":
      return `Rotation de ${pointName(points, point.of)} (${point.angle ?? 0}°)`;
    case "translate":
      return `Translation de ${pointName(points, point.of)}`;
    default:
      return "Point libre";
  }
}

function lineCircleIntersections(line, circle) {
  const { a, dir } = line;
  const fx = a.x - circle.center.x;
  const fy = a.y - circle.center.y;
  const aa = dir.x * dir.x + dir.y * dir.y;
  if (aa < EPS) return [];
  const bb = 2 * (fx * dir.x + fy * dir.y);
  const cc = fx * fx + fy * fy - circle.radius * circle.radius;
  const disc = bb * bb - 4 * aa * cc;
  if (disc < -1e-9) return [];
  if (Math.abs(disc) <= 1e-9) {
    const t = -bb / (2 * aa);
    return [{ x: a.x + dir.x * t, y: a.y + dir.y * t }];
  }
  const root = Math.sqrt(disc);
  const t1 = (-bb - root) / (2 * aa);
  const t2 = (-bb + root) / (2 * aa);
  return [t1, t2].sort((m, n) => m - n).map((t) => ({ x: a.x + dir.x * t, y: a.y + dir.y * t }));
}

function lineLineIntersections(l1, l2) {
  const det = l1.dir.x * l2.dir.y - l1.dir.y * l2.dir.x;
  if (Math.abs(det) < 1e-9) return [];
  const dx = l2.a.x - l1.a.x;
  const dy = l2.a.y - l1.a.y;
  const t = (dx * l2.dir.y - dy * l2.dir.x) / det;
  return [{ x: l1.a.x + l1.dir.x * t, y: l1.a.y + l1.dir.y * t }];
}

function circleCircleIntersections(c1, c2) {
  const d = dist(c1.center, c2.center);
  if (d < EPS) return [];
  if (d > c1.radius + c2.radius + 1e-9) return [];
  if (d < Math.abs(c1.radius - c2.radius) - 1e-9) return [];
  const a = (c1.radius ** 2 - c2.radius ** 2 + d * d) / (2 * d);
  const hSq = c1.radius ** 2 - a * a;
  const h = hSq <= 0 ? 0 : Math.sqrt(hSq);
  const mx = c1.center.x + (a * (c2.center.x - c1.center.x)) / d;
  const my = c1.center.y + (a * (c2.center.y - c1.center.y)) / d;
  const rx = (-(c2.center.y - c1.center.y) * h) / d;
  const ry = ((c2.center.x - c1.center.x) * h) / d;
  if (h === 0) return [{ x: mx, y: my }];
  return [
    { x: mx + rx, y: my + ry },
    { x: mx - rx, y: my - ry },
  ];
}

/**
 * Recalcule toute la construction.
 * Retourne { points, objects, errors } où les points portent leur position
 * résolue et les objets leur géométrie prête au tracé.
 */
export function solveGeometry(geometry = {}) {
  const geo = { ...GEO_DEFAULTS, ...geometry };
  const rawPoints = Array.isArray(geo.points) ? geo.points : [];
  const rawObjects = Array.isArray(geo.objects) ? geo.objects : [];
  const pointById = new Map(rawPoints.map((p) => [p.id, p]));
  const objectById = new Map(rawObjects.map((o) => [o.id, o]));
  const errors = [];
  const pointCache = new Map();
  const objectCache = new Map();
  const visitingPoints = new Set();
  const visitingObjects = new Set();

  const resolvePoint = (id) => {
    if (!id) return null;
    if (pointCache.has(id)) return pointCache.get(id);
    const raw = pointById.get(id);
    if (!raw) return null;
    if (visitingPoints.has(id)) {
      errors.push(`Dépendance circulaire sur le point ${raw.name || id}.`);
      return null;
    }
    visitingPoints.add(id);
    let position = null;

    switch (raw.kind) {
      case "midpoint": {
        const a = resolvePoint(raw.a);
        const b = resolvePoint(raw.b);
        if (a && b) position = { x: (a.x + b.x) / 2, y: (a.y + b.y) / 2 };
        else errors.push(`Milieu ${raw.name || id} : points manquants.`);
        break;
      }
      case "intersection": {
        const first = resolveObject(raw.a);
        const second = resolveObject(raw.b);
        if (first && second) {
          let solutions = [];
          if (first.kind === "circle" && second.kind === "circle") solutions = circleCircleIntersections(first, second);
          else if (first.kind === "circle" && second.dir) solutions = lineCircleIntersections(second, first);
          else if (second.kind === "circle" && first.dir) solutions = lineCircleIntersections(first, second);
          else if (first.dir && second.dir) solutions = lineLineIntersections(first, second);
          const index = Math.max(0, Number(raw.index) || 0);
          if (solutions[index]) position = solutions[index];
          else errors.push(`Intersection ${raw.name || id} : aucune solution.`);
        } else {
          errors.push(`Intersection ${raw.name || id} : objets manquants.`);
        }
        break;
      }
      case "polar": {
        const origin = resolvePoint(raw.of);
        const angle = ((Number(raw.angle) || 0) * Math.PI) / 180;
        const distance = Number(raw.distance) || 0;
        if (origin) position = { x: origin.x + Math.cos(angle) * distance, y: origin.y + Math.sin(angle) * distance };
        break;
      }
      case "reflect": {
        const source = resolvePoint(raw.of);
        const axis = resolveObject(raw.over);
        if (source && axis && axis.dir) {
          const { a, dir } = axis;
          const len = Math.hypot(dir.x, dir.y) || 1;
          const ux = dir.x / len;
          const uy = dir.y / len;
          const t = (source.x - a.x) * ux + (source.y - a.y) * uy;
          const proj = { x: a.x + ux * t, y: a.y + uy * t };
          position = { x: 2 * proj.x - source.x, y: 2 * proj.y - source.y };
        } else {
          errors.push(`Symétrie ${raw.name || id} : axe manquant.`);
        }
        break;
      }
      case "rotate": {
        const source = resolvePoint(raw.of);
        const center = resolvePoint(raw.center);
        if (source && center) {
          const angle = ((Number(raw.angle) || 0) * Math.PI) / 180;
          const dx = source.x - center.x;
          const dy = source.y - center.y;
          position = {
            x: center.x + dx * Math.cos(angle) - dy * Math.sin(angle),
            y: center.y + dx * Math.sin(angle) + dy * Math.cos(angle),
          };
        } else {
          errors.push(`Rotation ${raw.name || id} : centre ou point manquant.`);
        }
        break;
      }
      case "translate": {
        const source = resolvePoint(raw.of);
        if (source) position = { x: source.x + (Number(raw.dx) || 0), y: source.y + (Number(raw.dy) || 0) };
        break;
      }
      case "free":
      default:
        position = { x: Number(raw.x) || 0, y: Number(raw.y) || 0 };
    }

    visitingPoints.delete(id);
    if (position && Number.isFinite(position.x) && Number.isFinite(position.y)) {
      const resolved = { ...raw, ...position };
      pointCache.set(id, resolved);
      return resolved;
    }
    pointCache.set(id, null);
    return null;
  };

  const resolveObject = (id) => {
    if (!id) return null;
    if (objectCache.has(id)) return objectCache.get(id);
    const raw = objectById.get(id);
    if (!raw) return null;
    if (visitingObjects.has(id)) {
      errors.push("Dépendance circulaire entre objets.");
      return null;
    }
    visitingObjects.add(id);
    let resolved = null;

    switch (raw.kind) {
      case "segment":
      case "line":
      case "ray":
      case "vector": {
        const a = resolvePoint(raw.a);
        const b = resolvePoint(raw.b);
        if (a && b && dist(a, b) > 1e-7) {
          resolved = { ...raw, kind: raw.kind, a, b, dir: { x: b.x - a.x, y: b.y - a.y }, length: dist(a, b) };
        } else {
          errors.push(`${GEO_OBJECT_KINDS[raw.kind] || "Objet"} : points confondus ou manquants.`);
        }
        break;
      }
      case "parallel":
      case "perpendicular": {
        const through = resolvePoint(raw.through);
        const ref = resolveObject(raw.ref);
        if (through && ref && ref.dir) {
          const dir =
            raw.kind === "parallel" ? { x: ref.dir.x, y: ref.dir.y } : { x: -ref.dir.y, y: ref.dir.x };
          resolved = {
            ...raw,
            a: through,
            b: { x: through.x + dir.x, y: through.y + dir.y },
            dir,
            derived: true,
          };
        } else {
          errors.push(`${GEO_OBJECT_KINDS[raw.kind]} : référence manquante.`);
        }
        break;
      }
      case "circle": {
        const center = resolvePoint(raw.center);
        let radius = Number(raw.radius);
        if (raw.through) {
          const through = resolvePoint(raw.through);
          if (center && through) radius = dist(center, through);
        }
        if (center && Number.isFinite(radius) && radius > 1e-7) {
          resolved = { ...raw, center, radius };
        } else {
          errors.push("Cercle : rayon nul ou centre manquant.");
        }
        break;
      }
      case "polygon": {
        const verts = (raw.points || []).map(resolvePoint).filter(Boolean);
        if (verts.length >= 3) resolved = { ...raw, verts };
        else errors.push("Polygone : au moins trois sommets valides sont nécessaires.");
        break;
      }
      case "arc": {
        const center = resolvePoint(raw.center);
        const a = resolvePoint(raw.a);
        const b = resolvePoint(raw.b);
        if (center && a && b) resolved = { ...raw, center, a, b, radius: dist(center, a) };
        else errors.push("Arc : centre ou extrémités manquants.");
        break;
      }
      case "angle": {
        const a = resolvePoint(raw.a);
        const vertex = resolvePoint(raw.vertex);
        const b = resolvePoint(raw.b);
        if (a && vertex && b) {
          const v1 = { x: a.x - vertex.x, y: a.y - vertex.y };
          const v2 = { x: b.x - vertex.x, y: b.y - vertex.y };
          const n1 = Math.hypot(v1.x, v1.y);
          const n2 = Math.hypot(v2.x, v2.y);
          if (n1 > EPS && n2 > EPS) {
            const cos = Math.max(-1, Math.min(1, (v1.x * v2.x + v1.y * v2.y) / (n1 * n2)));
            const deg = (Math.acos(cos) * 180) / Math.PI;
            resolved = { ...raw, a, vertex, b, angle: deg, radius: Number(raw.radius) || 1.2 };
          } else {
            errors.push("Angle dégénéré.");
          }
        } else {
          errors.push("Angle : points manquants.");
        }
        break;
      }
      case "protractor": {
        const center = resolvePoint(raw.center);
        const a = resolvePoint(raw.a);
        if (center && a) resolved = { ...raw, center, a, radius: Number(raw.radius) || 2.2 };
        else errors.push("Rapporteur : centre ou repère manquant.");
        break;
      }
      default:
        resolved = { ...raw };
    }

    visitingObjects.delete(id);
    objectCache.set(id, resolved);
    return resolved;
  };

  const points = rawPoints.map((raw) => {
    const resolved = resolvePoint(raw.id);
    return resolved || { ...raw, x: 0, y: 0, missing: true };
  });
  const objects = rawObjects.map((raw) => resolveObject(raw.id)).filter(Boolean);

  return { geometry: geo, points, objects, errors: [...new Set(errors)] };
}

/** Pas de graduation « rond » pour un intervalle donné. */
export function niceStep(span, target = 10) {
  if (!Number.isFinite(span) || span <= 0) return 1;
  const raw = span / Math.max(2, target);
  const pow = 10 ** Math.floor(Math.log10(raw));
  const norm = raw / pow;
  const mult = norm <= 1 ? 1 : norm <= 2 ? 2 : norm <= 5 ? 5 : 10;
  return mult * pow;
}

export function formatMeasure(value, decimals = 2) {
  if (!Number.isFinite(value)) return "—";
  return String(Math.round(value * 10 ** decimals) / 10 ** decimals).replace(".", ",");
}