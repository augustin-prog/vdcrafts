import { HISTORICAL_YEARS, historicalUrls } from "./historicalMaps.js";

const WORLD_URLS = [
  "https://cdn.jsdelivr.net/gh/johan/world.geo.json@master/countries.geo.json",
  "https://raw.githubusercontent.com/johan/world.geo.json/master/countries.geo.json",
];

const SOURCES = {
  world: { urls: WORLD_URLS },
  europe: {
    urls: WORLD_URLS,
    bbox: [-25, 34.5, 44, 71.5],
    exclude: [
      [-25, 5, 60, 34.5],
      [-20, 5, 12, 36.5],
      [34, 30, 60, 37.5],
    ],
  },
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

const trustedMapUrls = new Set([
  ...Object.values(SOURCES).flatMap(source => source.urls),
  ...HISTORICAL_YEARS.flatMap(({file}) => historicalUrls(file)),
]);
export const MAX_MAP_BYTES = 32_000_000;
const cache = new Map();

export function assertMapUrls(urls) {
  if (!Array.isArray(urls) || !urls.length || urls.length > 2 || !urls.every(url => typeof url === "string" && trustedMapUrls.has(url))) {
    throw new Error("Source cartographique non autorisée.");
  }
  return [...urls];
}

function assertMapFilters(source) {
  const box = b => Array.isArray(b) && b.length===4 && b.every(Number.isFinite) &&
    b[0]>=-180 && b[2]<=180 && b[1]>=-90 && b[3]<=90 && b[0]<b[2] && b[1]<b[3];
  if (source.bbox != null && !box(source.bbox)) throw new Error("Zone cartographique invalide.");
  if (source.exclude != null && (!Array.isArray(source.exclude) || source.exclude.length>20 || !source.exclude.every(box))) throw new Error("Exclusions cartographiques invalides.");
  const names = source.name == null ? [] : Array.isArray(source.name) ? source.name : [source.name];
  if (names.length>20 || !names.every(n=>typeof n==="string" && n.length<=200)) throw new Error("Nom cartographique invalide.");
}

// A map document must not make a visitor contact an arbitrary server.
// Read a bounded response, without cookies, redirection or page referrer.
export async function fetchJson(urls) {
  const allowed = assertMapUrls(urls);
  let lastError;
  for (const url of allowed) {
    try {
      const res = await fetch(url, { mode: "cors", credentials: "omit", redirect: "error", referrerPolicy: "no-referrer", signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const length = Number(res.headers.get("content-length"));
      if (length > MAX_MAP_BYTES || !res.body) throw new Error("Fond cartographique trop volumineux.");
      const reader = res.body.getReader();
      const decoder = new TextDecoder();
      let size=0, json="";
      try {
        for (;;) {
          const {done,value} = await reader.read();
          if (done) break;
          size += value.byteLength;
          if (size>MAX_MAP_BYTES) throw new Error("Fond cartographique trop volumineux.");
          json += decoder.decode(value,{stream:true});
        }
      } finally {
        await reader.cancel().catch(()=>{});
        reader.releaseLock();
      }
      return JSON.parse(json + decoder.decode());
    } catch (err) {
      lastError = err;
    }
  }
  throw lastError || new Error("Fond de carte indisponible");
}

function boundedCacheSet(map, key, value, max) {
  map.set(key,value);
  if (map.size>max) map.delete(map.keys().next().value);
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

/** Centre approximatif du plus grand anneau : situe une entité dans une zone. */
function featureCenter(feature) {
  let center = [0, 0];
  let bestArea = 0;
  ringsOf(feature.geometry).forEach((ring) => {
    if (ring.length < 3) return;
    let area = 0;
    let sx = 0;
    let sy = 0;
    for (let i = 0; i < ring.length; i += 1) {
      const [x1, y1] = ring[i];
      const [x2, y2] = ring[(i + 1) % ring.length];
      area += x1 * y2 - x2 * y1;
      sx += x1;
      sy += y1;
    }
    area = Math.abs(area / 2);
    if (area > bestArea) {
      bestArea = area;
      center = [sx / ring.length, sy / ring.length];
    }
  });
  return center;
}

/** Part minimale du cadre qu'une entité doit couvrir pour être conservée. */
const MIN_FRAME_SHARE = 0.01;

/**
 * Filtre les entités d'un fond de carte.
 * - `bbox` : cadre de la zone. Une entité entièrement dedans est gardée ; une
 *   entité qui déborde (Russie dans l'Europe) est gardée si elle occupe une part
 *   réelle du cadre ; les confettis de bord sont écartés.
 * - `exclude` : rectangles dont le centre des entités est écarté (pays voisins
 *   qui ne font pas partie de la zone : Afrique du Nord dans l'Europe, Arabie
 *   dans l'Afrique…).
 */
function normalizeFeatures(geojson, bbox, nameMatch, exclude) {
  if (!Array.isArray(geojson?.features) || geojson.features.length>20_000) throw new Error("Fond GeoJSON invalide ou trop complexe.");
  let positions = 0;
  const list = geojson.features.filter(f => {
    if (!f?.geometry || !["Polygon","MultiPolygon"].includes(f.geometry.type)) return false;
    const g=f.geometry;
    if (!Array.isArray(g.coordinates)) throw new Error("Coordonnées GeoJSON invalides.");
    if (g.type==="MultiPolygon" && !g.coordinates.every(Array.isArray)) throw new Error("Coordonnées GeoJSON invalides.");
    for (const ring of ringsOf(g)) {
      if (!Array.isArray(ring)) throw new Error("Coordonnées GeoJSON invalides.");
      positions+=ring.length;
      if (positions>1_000_000 || !ring.every(p=>Array.isArray(p)&&p.length>=2&&Number.isFinite(p[0])&&Number.isFinite(p[1]))) throw new Error("Coordonnées GeoJSON invalides ou trop complexes.");
    }
    return true;
  });
  const needles = (Array.isArray(nameMatch) ? nameMatch : [nameMatch])
    .map((n) => (n ? String(n).trim().toLowerCase() : ""))
    .filter(Boolean);
  const frameArea = bbox ? Math.abs((bbox[2] - bbox[0]) * (bbox[3] - bbox[1])) || 1 : 1;

  const filtered = list.filter((f, index) => {
    if (bbox) {
      const b = featureBBox(f);
      const contained = b[0] >= bbox[0] && b[2] <= bbox[2] && b[1] >= bbox[1] && b[3] <= bbox[3];
      if (!contained) {
        // Une entité qui traverse l'antiméridien (archipels du Pacifique) a une
        // emprise de 360° : elle ne doit jamais envahir une zone.
        if (b[2] - b[0] > 180) return false;
        const overlapX = Math.min(b[2], bbox[2]) - Math.max(b[0], bbox[0]);
        const overlapY = Math.min(b[3], bbox[3]) - Math.max(b[1], bbox[1]);
        const share = overlapX > 0 && overlapY > 0 ? (overlapX * overlapY) / frameArea : 0;
        if (share < MIN_FRAME_SHARE) return false;
      }
    }
    if (Array.isArray(exclude) && exclude.length) {
      const c = featureCenter(f);
      const excluded = exclude.some(
        (r) => c[0] >= r[0] && c[0] <= r[2] && c[1] >= r[1] && c[1] <= r[3],
      );
      if (excluded) return false;
    }
    if (needles.length) {
      const name = String(featureName(f, index)).toLowerCase();
      if (!needles.some((n) => name.includes(n))) return false;
    }
    return true;
  });

  // Un même pays peut être découpé en plusieurs entités (Prusse, Hanovre…) :
  // `id` reste unique pour le rendu, `gid` regroupe les découpes d'un même pays
  // (coloriage et suppression portent sur tout le pays).
  const seen = new Map();
  return filtered.map((f, index) => {
    const props = f.properties || {};
    const base = String(
      f.id ?? props.code ?? props.CODE_REG ?? props.INSEE_REG ?? props.NAME ?? props.name ?? props.nom ?? "",
    ).trim();
    const gid = base || `f${index}`;
    const name =
      String(props.name || props.nom || props.NAME || props.SUBJECTO || "").trim() || "Territoire sans nom";
    const count = (seen.get(gid) || 0) + 1;
    seen.set(gid, count);
    // Code ISO stable (pays modernes) : sert uniquement à traduire l'étiquette.
    const code = /^[A-Za-z]{3}$/.test(base) ? base.toUpperCase() : null;
    return { id: count > 1 ? `${gid}#${count}` : gid, gid, name, code, rings: ringsOf(f.geometry) };
  });
}

export function buildMapData(geojson, options = {}) {
  const features = normalizeFeatures(geojson, options.bbox, options.name, options.exclude);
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

  // Cadre fixe : quand une zone est demandée, l'emprise affichée est celle de la
  // zone (et non celle des entités conservées). Le rendu recadre le débordement,
  // donc la carte reste bien délimitée.
  const frame = options.bbox
    ? {
        minX: options.bbox[0],
        maxX: options.bbox[2],
        minY: Math.min(mercator(0, options.bbox[1])[1], mercator(0, options.bbox[3])[1]),
        maxY: Math.max(mercator(0, options.bbox[1])[1], mercator(0, options.bbox[3])[1]),
      }
    : null;
  if (frame) {
    minX = frame.minX;
    maxX = frame.maxX;
    minY = frame.minY;
    maxY = frame.maxY;
  }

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

    return { id: feature.id, name: feature.name, code: feature.code || null, d, cx, cy, area: bestArea };
  });

  return { width, height, cover: Boolean(frame), features: out.filter((f) => f.d) };
}

export function loadMap(mapId) {
  mapId = Object.hasOwn(SOURCES,mapId) ? mapId : "world";
  if (!cache.has(mapId)) {
    const source = SOURCES[mapId];
    const promise = fetchJson(source.urls).then((geojson) =>
      buildMapData(geojson, { bbox: source.bbox, exclude: source.exclude }),
    );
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
  try { urls=assertMapUrls(urls); } catch(error) { return Promise.reject(error); }
  const key = urls.join("|");
  if (!rawCache.has(key)) {
    const promise = fetchJson(urls);
    promise.catch(() => { if(rawCache.get(key)===promise) rawCache.delete(key); });
    boundedCacheSet(rawCache,key,promise,8);
  }
  return rawCache.get(key);
}

const sourceCache = new Map();

/**
 * Fond de carte décrit par une source externe : { urls, bbox, name }.
 * `name` filtre les entités dont le nom contient la valeur (pays, région).
 */
export function loadMapFromSource(source) {
  try { assertMapUrls(source?.urls); assertMapFilters(source); } catch(error) { return Promise.reject(error); }
  const key = JSON.stringify({
    urls: source.urls,
    bbox: source.bbox || null,
    exclude: source.exclude || null,
    name: source.name || null,
  });
  if (!sourceCache.has(key)) {
    const promise = loadRaw(source.urls).then((geojson) =>
      buildMapData(geojson, { bbox: source.bbox, exclude: source.exclude, name: source.name }),
    );
    promise.catch(() => { if(sourceCache.get(key)===promise) sourceCache.delete(key); });
    boundedCacheSet(sourceCache,key,promise,32);
  }
  return sourceCache.get(key);
}

/** Nombre d'entités correspondant au filtre, sans construire les tracés. */
export async function countMapFeatures(source) {
  assertMapFilters(source);
  const geojson = await loadRaw(source.urls);
  return normalizeFeatures(geojson, source.bbox, source.name, source.exclude).length;
}