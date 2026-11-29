const WORLD_URLS = [
  "https://cdn.jsdelivr.net/gh/johan/world.geo.json@master/countries.geo.json",
  "https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json",
];

const SOURCES = {
  world: { urls: WORLD_URLS },
  europe: { urls: WORLD_URLS, bbox: [-25, 33, 45, 72] },
  "france-reg": {
    urls: [
      "https://cdn.jsdelivr.net/gh/gregoiredavid/france-geojson@master/regions-version-simplifiee.geojson",
      "https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/regions-version-simplifiee.geojson",
    ],
  },
  "france-dept": {
    urls: [
      "https://cdn.jsdelivr.net/gh/gregoiredavid/france-geojson@master/departements-version-simplifiee.geojson",
      "https://raw.githubusercontent.com/gregoiredavid/france-geojson/master/departements-version-simplifiee.geojson",
    ],
  },
};

const cache = new Map();

async function fetchJson(urls) {
  let lastError;
  for (const url of urls) {
    try {
      const res = await fetch(url, { mode: "cors" });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("Fond de carte indisponible");
}

function mercator(lon, lat) {
  const clamped = Math.max(-85, Math.min(85, lat));
  const y = Math.log(Math.tan(Math.PI / 4 + (clamped * Math.PI) / 360)) * (180 / Math.PI);
  return [lon, y];
}

function ringsOf(geometry) {
  if (!geometry) return [];
  if (geometry.type === "Polygon") return geometry.coordinates;
  if (geometry.type === "MultiPolygon") return geometry.coordinates.flat();
  return [];
}

function featureBBox(feature) {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  ringsOf(feature.geometry).forEach((ring) => {
    ring.forEach(([lon, lat]) => {
      if (lon < minX) minX = lon;
      if (lon > maxX) maxX = lon;
      if (lat < minY) minY = lat;
      if (lat > maxY) maxY = lat;
    });
  });
  return [minX, minY, maxX, maxY];
}

function featureName(f, index) {
  const props = f.properties || {};
  return props.name || props.nom || props.NAME || String(f.id ?? props.code ?? `f${index}`);
}

function normalizeFeatures(geojson, bbox, nameMatch) {
  const list = (geojson.features || []).filter((f) => f.geometry);
  const needles = (Array.isArray(nameMatch) ? nameMatch : [nameMatch])
    .map((n) => (n ? String(n).trim().toLowerCase() : ""))
    .filter(Boolean);
  const filtered = list.filter((f, index) => {
    if (bbox) {
      const b = featureBBox(f);
      if (!(b[2] >= bbox[0] && b[0] <= bbox[2] && b[3] >= bbox[1] && b[1] <= bbox[3])) return false;
    }
    if (needles.length) {
      const name = String(featureName(f, index)).toLowerCase();
      if (!needles.some((n) => name.includes(n))) return false;
    }
    return true;
  });

  return filtered.map((f, index) => {
    const props = f.properties || {};
    const id = String(f.id ?? props.code ?? props.CODE_REG ?? props.INSEE_REG ?? props.NAME ?? props.nom ?? `f${index}`);
    const name = props.name || props.nom || props.NAME || id;
    return { id, name, rings: ringsOf(f.geometry) };
  });
}

export function buildMapData(geojson, options = {}) {
  const features = normalizeFeatures(geojson, options.bbox, options.name);
  const projected = [];
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  features.forEach((feature) => {
    const rings = feature.rings.map((ring) =>
      ring.map(([lon, lat]) => {
        const p = mercator(lon, lat);
        if (p[0] < minX) minX = p[0];
        if (p[0] > maxX) maxX = p[0];
        if (p[1] < minY) minY = p[1];
        if (p[1] > maxY) maxY = p[1];
        return p;
      }),
    );
    projected.push({ ...feature, rings });
  });

  const spanX = Math.max(maxX - minX, 1e-6);
  const spanY = Math.max(maxY - minY, 1e-6);
  const width = 1000;
  const height = Math.round((spanY / spanX) * width * 100) / 100;

  const out = projected.map((feature) => {
    let d = "";
    let bestArea = 0;
    let cx = 0;
    let cy = 0;

    feature.rings.forEach((ring) => {
      if (ring.length < 3) return;
      const pts = ring.map(([x, y]) => [
        Math.round(((x - minX) / spanX) * width * 100) / 100,
        Math.round(((maxY - y) / spanY) * height * 100) / 100,
      ]);
      d += `M${pts.map((p) => `${p[0]} ${p[1]}`).join("L")}Z`;
      let area = 0;
      let sx = 0;
      let sy = 0;
      for (let i = 0; i < pts.length; i += 1) {
        const [x1, y1] = pts[i];
        const [x2, y2] = pts[(i + 1) % pts.length];
        area += x1 * y2 - x2 * y1;
        sx += x1;
        sy += y1;
      }
      area = Math.abs(area / 2);
      if (area > bestArea) {
        bestArea = area;
        cx = sx / pts.length;
        cy = sy / pts.length;
      }
    });

    return { id: feature.id, name: feature.name, d, cx, cy, area: bestArea };
  });

  return { width, height, features: out.filter((f) => f.d) };
}

export function loadMap(mapId) {
  if (!cache.has(mapId)) {
    const source = SOURCES[mapId] || SOURCES.world;
    const promise = fetchJson(source.urls).then((geojson) => buildMapData(geojson, { bbox: source.bbox }));
    promise.catch(() => cache.delete(mapId));
    cache.set(mapId, promise);
  }
  return cache.get(mapId);
}

export function loadMapFromGeoJSON(geojson) {
  return buildMapData(geojson);
}

/* --------------------------- fonds par URL (historique) --------------------------- */

const rawCache = new Map();

function loadRaw(urls) {
  const key = urls.join("|");
  if (!rawCache.has(key)) {
    const promise = fetchJson(urls);
    promise.catch(() => rawCache.delete(key));
    rawCache.set(key, promise);
  }
  return rawCache.get(key);
}

const sourceCache = new Map();

/**
 * Fond de carte décrit par une source externe : { urls, bbox, name }.
 * `name` filtre les entités dont le nom contient la valeur (pays, région).
 */
export function loadMapFromSource(source) {
  const key = JSON.stringify({ urls: source.urls, bbox: source.bbox || null, name: source.name || null });
  if (!sourceCache.has(key)) {
    const promise = loadRaw(source.urls).then((geojson) =>
      buildMapData(geojson, { bbox: source.bbox, name: source.name }),
    );
    promise.catch(() => sourceCache.delete(key));
    sourceCache.set(key, promise);
  }
  return sourceCache.get(key);
}

/** Nombre d'entités correspondant au filtre, sans construire les tracés. */
export async function countMapFeatures(source) {
  const geojson = await loadRaw(source.urls);
  return normalizeFeatures(geojson, source.bbox, source.name).length;
}