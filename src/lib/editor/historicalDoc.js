import { createDoc, createElement } from "./model";
import { historicalUrls, nameQueries, yearLabel, zoneById } from "./historicalMaps";

/**
 * Proportions du cadre d'une zone (projection de Mercator) : le bloc carte est
 * dimensionné dessus, pour que le fond remplisse exactement son cadre.
 */
function frameAspect(bbox) {
  if (!bbox) return null;
  const mercY = (lat) => Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * (180 / Math.PI);
  const w = bbox[2] - bbox[0];
  const h = Math.abs(mercY(bbox[3]) - mercY(bbox[1]));
  return h > 0 ? w / h : null;
}

/**
 * Support historique vierge : un titre modifiable (zone + période) et le seul
 * fond cartographique. Aucune légende, aucun figuré, aucune interaction.
 */
export function buildHistoricalDoc({ year, file, zoneId = "world", name = "", title, width = 1280, height = 720 }) {
  const zone = zoneById(zoneId);
  const doc = createDoc({ width, height });
  const page = doc.pages[0];
  const layer = page.layers[0];
  const heading = title || `${(name || "").trim() || zone.label} — ${yearLabel(year)}`;

  // Bloc carte calé sur les proportions de la zone : le fond la remplit
  // exactement, sans bandes vides ni débordement.
  const boxW = width - 112;
  const boxH = height - 138;
  const aspect = frameAspect(zone.bbox);
  let mapW = boxW;
  let mapH = boxH;
  if (aspect) {
    if (boxW / boxH > aspect) {
      mapH = boxH;
      mapW = Math.round(boxH * aspect);
    } else {
      mapW = boxW;
      mapH = Math.round(boxW / aspect);
    }
  }
  const mapX = 56 + Math.round((boxW - mapW) / 2);
  const mapY = 92 + Math.round((boxH - mapH) / 2);

  page.elements = [
    createElement("text", {
      layerId: layer.id,
      name: "Titre",
      x: 56,
      y: 26,
      w: width - 112,
      h: 52,
      text: heading,
      style: { fontSize: 34, fontWeight: "800" },
    }),
    createElement("map", {
      layerId: layer.id,
      name: `Fond historique — ${zone.label}`,
      mapId: `hist-${year}`,
      x: mapX,
      y: mapY,
      w: mapW,
      h: mapH,
      map: { showBorders: true, showNames: false },
      geoSource: {
        urls: historicalUrls(file),
        bbox: zone.bbox,
        exclude: zone.exclude || null,
        name: nameQueries(name).length ? nameQueries(name) : null,
      },
    }),
  ];

  return doc;
}

/** Support vierge construit sur une carte importée par l'utilisateur. */
export function buildImportedMapDoc({ geojson, title, width = 1280, height = 720 }) {
  const doc = createDoc({ width, height });
  const page = doc.pages[0];
  const layer = page.layers[0];
  const heading = title || "Carte importée";

  const map = createElement("map", {
    layerId: layer.id,
    name: `Carte — ${heading}`,
    mapId: "custom",
    x: 56,
    y: 92,
    w: width - 112,
    h: height - 138,
    map: { showBorders: true, showNames: false },
  });
  map.customGeo = geojson;

  page.elements = [
    createElement("text", {
      layerId: layer.id,
      name: "Titre",
      x: 56,
      y: 26,
      w: width - 112,
      h: 52,
      text: heading,
      style: { fontSize: 34, fontWeight: "800" },
    }),
    map,
  ];

  return doc;
}