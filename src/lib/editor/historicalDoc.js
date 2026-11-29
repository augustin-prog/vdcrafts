import { createDoc, createElement } from "./model";
import { historicalUrls, nameQueries, yearLabel, zoneById } from "./historicalMaps";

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
      x: 56,
      y: 92,
      w: width - 112,
      h: height - 138,
      map: { showBorders: true, showNames: false },
      geoSource: {
        urls: historicalUrls(file),
        bbox: zone.bbox,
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