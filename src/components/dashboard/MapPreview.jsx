import MapShape from "@/components/editor/MapShape";

/** Aperçu d'un fond de carte vectoriel, chargé depuis la bibliothèque existante. */
export default function MapPreview({ mapId, width = 320, height = 180 }) {
  return (
    <svg
      viewBox={`0 0 ${width} ${height}`}
      className="h-full w-full"
      role="img"
      aria-label={`Aperçu du fond de carte ${mapId}`}
    >
      <MapShape el={{ w: width, h: height, map: { id: mapId, showBorders: true, showNames: false } }} />
    </svg>
  );
}