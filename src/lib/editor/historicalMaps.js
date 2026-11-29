/**
 * Bibliothèque de fonds cartographiques historiques.
 *
 * Source unique et vérifiable : « Historical Basemaps » d'André Ourednik
 * (https://github.com/aourednik/historical-basemaps), jeu de données GeoJSON
 * de frontières historiques publié sous licence GPL-3.0. Chaque fichier couvre
 * le monde entier pour une année donnée ; aucune carte n'est inventée et aucune
 * carte contemporaine n'est présentée comme historique.
 *
 * Le jeu de données est en cours d'enrichissement : ses auteurs recommandent de
 * recouper les tracés avec d'autres sources pour un usage académique.
 *
 * Ajouter une année = ajouter une ligne dans RAW (fichier présent dans le dépôt).
 * La recherche ci-dessous est purement locale : aucun appel d'IA, aucun crédit.
 */

export const HISTORICAL_SOURCE = {
  name: "Historical Basemaps — André Ourednik",
  url: "https://github.com/aourednik/historical-basemaps",
  license: "GPL-3.0 — attribution et partage à l'identique",
  licenseUrl: "https://www.gnu.org/licenses/gpl-3.0.html",
  note: "Reconstitution de frontières historiques, en cours d'enrichissement : à recouper avec d'autres sources pour un travail académique.",
};

// [année, fichier GeoJSON du dépôt]
const RAW = [
  [-123000, "world_bc123000.geojson"],
  [-10000, "world_bc10000.geojson"],
  [-8000, "world_bc8000.geojson"],
  [-5000, "world_bc5000.geojson"],
  [-4000, "world_bc4000.geojson"],
  [-3000, "world_bc3000.geojson"],
  [-2000, "world_bc2000.geojson"],
  [-1500, "world_bc1500.geojson"],
  [-1000, "world_bc1000.geojson"],
  [-700, "world_bc700.geojson"],
  [-500, "world_bc500.geojson"],
  [-400, "world_bc400.geojson"],
  [-323, "world_bc323.geojson"],
  [-300, "world_bc300.geojson"],
  [-200, "world_bc200.geojson"],
  [-100, "world_bc100.geojson"],
  [-1, "world_bc1.geojson"],
  [100, "world_100.geojson"],
  [200, "world_200.geojson"],
  [300, "world_300.geojson"],
  [400, "world_400.geojson"],
  [500, "world_500.geojson"],
  [600, "world_600.geojson"],
  [700, "world_700.geojson"],
  [800, "world_800.geojson"],
  [900, "world_900.geojson"],
  [1000, "world_1000.geojson"],
  [1100, "world_1100.geojson"],
  [1200, "world_1200.geojson"],
  [1279, "world_1279.geojson"],
  [1300, "world_1300.geojson"],
  [1400, "world_1400.geojson"],
  [1492, "world_1492.geojson"],
  [1500, "world_1500.geojson"],
  [1530, "world_1530.geojson"],
  [1600, "world_1600.geojson"],
  [1650, "world_1650.geojson"],
  [1700, "world_1700.geojson"],
  [1715, "world_1715.geojson"],
  [1783, "world_1783.geojson"],
  [1800, "world_1800.geojson"],
  [1815, "world_1815.geojson"],
  [1878, "world_1878.geojson"],
  [1880, "world_1880.geojson"],
  [1900, "world_1900.geojson"],
  [1914, "world_1914.geojson"],
  [1920, "world_1920.geojson"],
  [1930, "world_1930.geojson"],
  [1938, "world_1938.geojson"],
  [1945, "world_1945.geojson"],
  [1960, "world_1960.geojson"],
  [1994, "world_1994.geojson"],
  [2000, "world_2000.geojson"],
  [2010, "world_2010.geojson"],
];

export const HISTORICAL_YEARS = RAW.map(([year, file]) => ({ year, file }));

/**
 * Zones de recadrage : `bbox` = cadre affiché (ouest, sud, est, nord) et
 * `exclude` = rectangles dont le centre des entités est écarté, pour ne pas
 * afficher des pays voisins qui ne font pas partie de la zone (Afrique du Nord
 * et Levant dans l'Europe, Arabie et Iran dans l'Afrique, Afrique dans l'Asie).
 */
export const HISTORICAL_ZONES = [
  { id: "world", label: "Monde", bbox: null, exclude: null },
  {
    id: "europe",
    label: "Europe",
    bbox: [-25, 34.5, 44, 71.5],
    exclude: [
      [-25, 5, 60, 34.5],
      [-20, 5, 12, 36.5],
      [34, 30, 60, 37.5],
    ],
  },
  {
    id: "afrique",
    label: "Afrique",
    bbox: [-20, -36, 51.5, 37.5],
    exclude: [
      [34, 12, 66, 42],
      [42, 8, 66, 20],
    ],
  },
  {
    id: "asie",
    label: "Asie",
    bbox: [25, -12, 150, 78],
    exclude: [
      [-20, -40, 44, 16],
      [44, -40, 52, 12],
      [-25, 45, 32, 75],
    ],
  },
  { id: "amerique-nord", label: "Amérique du Nord", bbox: [-170, 7, -50, 75], exclude: null },
  { id: "amerique-sud", label: "Amérique du Sud", bbox: [-85, -56, -33, 13], exclude: null },
  { id: "oceanie", label: "Océanie", bbox: [110, -48, 180, 0], exclude: null },
];

/** Périodes proposées quand l'utilisateur ne connaît pas d'année précise. */
export const HISTORICAL_PERIODS = [
  { id: "", label: "Aucune période précise" },
  { id: "antiquite", label: "Antiquité (3000 av. J.-C. – 476)", from: -3000, to: 476 },
  { id: "moyen-age", label: "Moyen Âge (476 – 1492)", from: 476, to: 1492 },
  { id: "moderne", label: "Époque moderne (1492 – 1789)", from: 1492, to: 1789 },
  { id: "revolution", label: "Révolution et Empire (1789 – 1815)", from: 1789, to: 1815 },
  { id: "xixe", label: "XIXe siècle (1815 – 1914)", from: 1815, to: 1914 },
  { id: "xxe", label: "XXe siècle (1914 – 2000)", from: 1914, to: 2000 },
  { id: "xxie", label: "XXIe siècle (2000 – aujourd'hui)", from: 2000, to: 2100 },
];

// Écart toléré : au-delà, la carte n'est plus « suffisamment proche » et on le dit.
export const CLOSE_GAP = 60;
export const MAX_GAP = 150;

export function yearLabel(year) {
  if (year < 0) return `${Math.abs(year).toLocaleString("fr-FR")} av. J.-C.`;
  return String(year);
}

export function zoneById(id) {
  return HISTORICAL_ZONES.find((z) => z.id === id) || HISTORICAL_ZONES[0];
}

export function periodById(id) {
  return HISTORICAL_PERIODS.find((p) => p.id === id) || HISTORICAL_PERIODS[0];
}

/**
 * Le jeu de données nomme les entités en anglais. Ce petit dictionnaire permet
 * de chercher avec les noms français courants ; le texte saisi reste essayé
 * tel quel, et rien d'autre n'est inventé.
 */
const NAME_ALIASES = {
  allemagne: ["Germany", "Prussia", "Holy Roman Empire"],
  autriche: ["Austria", "Austro-Hungarian Empire"],
  belgique: ["Belgium"],
  "etats-unis": ["United States", "USA"],
  "royaume-uni": ["United Kingdom", "Great Britain", "England"],
  "pays-bas": ["Netherlands", "Dutch Republic"],
  espagne: ["Spain"],
  portugal: ["Portugal"],
  italie: ["Italy", "Papal States"],
  irlande: ["Ireland"],
  suisse: ["Switzerland"],
  pologne: ["Poland", "Polish-Lithuanian Commonwealth"],
  russie: ["Russia", "Russian Empire", "Soviet Union", "USSR"],
  ukraine: ["Ukraine"],
  suede: ["Sweden"],
  norvege: ["Norway"],
  danemark: ["Denmark"],
  finlande: ["Finland"],
  grece: ["Greece", "Ottoman Empire"],
  turquie: ["Turkey", "Ottoman Empire"],
  roumanie: ["Romania"],
  hongrie: ["Hungary", "Austro-Hungarian Empire"],
  tchequie: ["Czechia", "Bohemia", "Czechoslovakia"],
  serbie: ["Serbia", "Yugoslavia"],
  croatie: ["Croatia", "Yugoslavia"],
  bulgarie: ["Bulgaria"],
  egypte: ["Egypt"],
  maroc: ["Morocco"],
  algerie: ["Algeria"],
  tunisie: ["Tunisia"],
  senegal: ["Senegal"],
  mali: ["Mali"],
  nigeria: ["Nigeria"],
  "afrique du sud": ["South Africa"],
  canada: ["Canada"],
  mexique: ["Mexico"],
  bresil: ["Brazil"],
  argentine: ["Argentina"],
  chine: ["China"],
  inde: ["India", "Mughal Empire"],
  japon: ["Japan"],
  coree: ["Korea"],
  vietnam: ["Vietnam"],
  australie: ["Australia"],
  indonesie: ["Indonesia", "Dutch East Indies"],
  iran: ["Iran", "Persia"],
  irak: ["Iraq", "Mesopotamia"],
  israel: ["Israel"],
  "arabie saoudite": ["Saudi Arabia"],
};

const normalizeName = (value) =>
  String(value || "")
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "");

/** Noms à chercher dans les données pour une saisie française. */
export function nameQueries(query) {
  const raw = String(query || "").trim();
  if (!raw) return [];
  const aliases = NAME_ALIASES[normalizeName(raw)] || [];
  return [raw, ...aliases].filter((value, index, list) => list.indexOf(value) === index);
}

export function historicalUrls(file) {
  return [
    `https://cdn.jsdelivr.net/gh/aourednik/historical-basemaps@master/geojson/${file}`,
    `https://raw.githubusercontent.com/aourednik/historical-basemaps/master/geojson/${file}`,
  ];
}

export function historicalTitle({ year, zoneId, name }) {
  const zone = zoneById(zoneId);
  return `${(name || "").trim() || zone.label} — ${yearLabel(year)}`;
}

/**
 * Recherche locale dans la bibliothèque.
 * - année exacte présente → « exact » ;
 * - années les plus proches (écart ≤ 150 ans) → « near », avec l'écart affiché ;
 * - période sans année → toutes les cartes de la période (« several »)
 * - rien de suffisamment proche → « none » (on ne propose pas une carte fausse)
 */
export function searchHistoricalMaps({ year, periodId, zoneId } = {}) {
  const zone = zoneById(zoneId);
  const period = periodById(periodId);
  const hasYear = typeof year === "number" && Number.isFinite(year);

  if (!hasYear) {
    if (!period.from) return { status: "incomplete", zone, period, proposals: [] };
    const inRange = HISTORICAL_YEARS.filter((y) => y.year >= period.from && y.year <= period.to);
    if (!inRange.length) return { status: "none", zone, period, proposals: [] };
    return {
      status: inRange.length === 1 ? "exact" : "several",
      zone,
      period,
      proposals: inRange.map((y) => ({ ...y, gap: 0 })),
    };
  }

  const exact = HISTORICAL_YEARS.find((y) => y.year === year);
  if (exact) return { status: "exact", zone, period: periodById(periodId), proposals: [{ ...exact, gap: 0 }] };

  const proposals = HISTORICAL_YEARS.map((y) => ({ ...y, gap: Math.abs(y.year - year) }))
    .sort((a, b) => a.gap - b.gap || a.year - b.year)
    .slice(0, 3)
    .filter((p) => p.gap <= MAX_GAP);

  if (!proposals.length) return { status: "none", zone, period: periodById(periodId), proposals: [] };
  return { status: "near", zone, period: periodById(periodId), proposals };
}