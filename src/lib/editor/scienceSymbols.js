/**
 * Bibliothèque de symboles scientifiques VDCrafts.
 * Chaque symbole est décrit dans une fenêtre 100 × 100 par des primitives
 * géométriques simples (ligne, cercle, rectangle, polygone, chemin, texte).
 * Tout est original et vectoriel : les symboles sont donc modifiables
 * (couleur, contour, taille, rotation) et exportables en SVG.
 *
 * Rôles de couleur :
 *  - "stroke" (défaut) : trait principal de l'objet
 *  - "fill"            : remplissage clair de l'objet
 *  - "accent"          : couleur d'accent (rayons, axes, flèches)
 *  - "muted"           : trait secondaire discret
 */

export const SCIENCE_CATEGORIES = [
  { id: "optique", label: "Optique" },
  { id: "mecanique", label: "Mécanique" },
  { id: "electricite", label: "Électricité" },
  { id: "chimie", label: "Chimie" },
  { id: "svt", label: "SVT" },
  { id: "technologie", label: "Technologie" },
];

const line = (x1, y1, x2, y2, role = "stroke", width = 2) => ({ k: "line", x1, y1, x2, y2, role, width });
const circle = (cx, cy, r, role = "stroke", width = 2) => ({ k: "circle", cx, cy, r, role, width });
const ellipse = (cx, cy, rx, ry, role = "stroke", width = 2) => ({ k: "ellipse", cx, cy, rx, ry, role, width });
const rect = (x, y, w, h, role = "stroke", rx = 0, width = 2) => ({ k: "rect", x, y, w, h, role, rx, width });
const poly = (pts, role = "stroke", close = false, width = 2) => ({ k: "poly", pts, role, close, width });
const path = (d, role = "stroke", width = 2, fill = false) => ({ k: "path", d, role, width, fill });
const label = (x, y, t, size = 11, role = "stroke") => ({ k: "text", x, y, t, size, role });

/* Petites flèches réutilisables (pointe en (x, y), orientée vers (dx, dy)). */
const arrowHead = (x, y, dx, dy, role = "accent") => {
  const len = Math.hypot(dx, dy) || 1;
  const ux = dx / len;
  const uy = dy / len;
  const px = -uy;
  const py = ux;
  const a = { x: x - ux * 10 + px * 5, y: y - uy * 10 + py * 5 };
  const b = { x: x - ux * 10 - px * 5, y: y - uy * 10 - py * 5 };
  return poly(
    [
      [x, y],
      [a.x, a.y],
      [b.x, b.y],
    ],
    role,
    true,
    1,
  );
};

const gearTeeth = Array.from({ length: 12 }, (_, i) => {
  const a = (i * Math.PI * 2) / 12;
  return circle(50 + Math.cos(a) * 33, 50 + Math.sin(a) * 33, 5, "fill", 1.5);
});

const S = (id, labelText, cat, shapes) => ({ id, label: labelText, cat, shapes });

export const SCIENCE_SYMBOLS = [
  /* ------------------------------- Optique ------------------------------- */
  S("lentille-convergente", "Lentille convergente", "optique", [
    ellipse(50, 50, 8, 34, "fill", 2),
    ellipse(50, 50, 8, 34, "stroke", 2),
    arrowHead(50, 12, 0, -1),
    arrowHead(50, 88, 0, 1),
    line(6, 50, 94, 50, "muted", 1),
  ]),
  S("lentille-divergente", "Lentille divergente", "optique", [
    path("M44 12 Q54 50 44 88", "stroke", 2),
    path("M56 12 Q46 50 56 88", "stroke", 2),
    arrowHead(50, 88, 0, 1, "muted"),
    line(6, 50, 94, 50, "muted", 1),
  ]),
  S("miroir-plan", "Miroir plan", "optique", [
    line(58, 10, 58, 90, "stroke", 3),
    ...Array.from({ length: 7 }, (_, i) => line(58, 14 + i * 11, 46, 22 + i * 11, "muted", 1.2)),
  ]),
  S("miroir-concave", "Miroir concave", "optique", [
    path("M40 10 Q66 50 40 90", "stroke", 3),
    ...Array.from({ length: 6 }, (_, i) => line(48, 18 + i * 12, 60, 24 + i * 12, "muted", 1.2)),
    line(10, 50, 40, 50, "muted", 1),
  ]),
  S("foyer", "Foyer (F)", "optique", [
    line(8, 50, 92, 50, "muted", 1),
    circle(50, 50, 4, "accent", 1.5),
    label(56, 42, "F", 13, "accent"),
  ]),
  S("rayon", "Rayon lumineux", "optique", [
    line(12, 74, 84, 30, "accent", 2),
    arrowHead(88, 28, 1, -0.65, "accent"),
  ]),
  S("axe-optique", "Axe optique", "optique", [
    line(6, 50, 94, 50, "muted", 1.2),
    circle(50, 50, 3, "stroke", 1.5),
    line(50, 34, 50, 66, "stroke", 1.2),
  ]),

  /* ------------------------------ Mécanique ------------------------------ */
  S("force", "Force (F)", "mecanique", [
    line(50, 88, 50, 26, "stroke", 3),
    arrowHead(50, 16, 0, -1, "stroke"),
    label(56, 32, "F", 13, "accent"),
  ]),
  S("vecteur-vitesse", "Vecteur vitesse (v)", "mecanique", [
    line(20, 80, 72, 36, "stroke", 3),
    arrowHead(78, 30, 0.85, -0.6, "stroke"),
    label(58, 24, "v", 13, "accent"),
  ]),
  S("trajectoire", "Trajectoire", "mecanique", [
    path("M12 82 Q50 6 88 82", "accent", 2),
    circle(12, 82, 4, "stroke", 1.5),
    circle(88, 82, 4, "stroke", 1.5),
    circle(50, 24, 5, "stroke", 1.5),
  ]),
  S("ressort", "Ressort", "mecanique", [
    path("M14 50 L26 36 L36 64 L46 36 L56 64 L66 36 L76 64 L86 50", "stroke", 2.4),
    line(8, 50, 14, 50, "muted", 1.5),
    line(86, 50, 92, 50, "muted", 1.5),
  ]),
  S("masse", "Masse (m)", "mecanique", [
    rect(32, 34, 36, 34, "fill", 3),
    rect(32, 34, 36, 34, "stroke", 3),
    label(43, 58, "m", 14, "accent"),
  ]),
  S("poulie", "Poulie", "mecanique", [
    circle(50, 38, 20, "stroke", 2),
    circle(50, 38, 3, "stroke", 1.5),
    line(50, 58, 50, 88, "muted", 1.5),
    line(30, 38, 16, 38, "muted", 1.5),
    line(70, 38, 84, 38, "muted", 1.5),
  ]),
  S("plan-incline", "Plan incliné", "mecanique", [
    poly(
      [
        [10, 86],
        [90, 86],
        [90, 34],
      ],
      "stroke",
      true,
      2,
    ),
    rect(58, 44, 16, 14, "fill", 2),
    rect(58, 44, 16, 14, "stroke", 2),
    line(66, 44, 52, 20, "accent", 2),
    arrowHead(50, 16, -0.6, -0.8, "accent"),
  ]),

  /* ------------------------------ Électricité ----------------------------- */
  S("pile", "Pile / générateur", "electricite", [
    line(12, 50, 38, 50, "stroke", 2),
    line(38, 24, 38, 76, "stroke", 3.4),
    line(62, 36, 62, 64, "stroke", 2),
    line(62, 50, 88, 50, "stroke", 2),
    label(30, 22, "+", 14, "accent"),
    label(66, 82, "−", 14, "accent"),
  ]),
  S("resistance", "Résistance", "electricite", [
    line(10, 50, 30, 50, "stroke", 2),
    rect(30, 38, 40, 24, "stroke", 2),
    line(70, 50, 90, 50, "stroke", 2),
    label(40, 56, "R", 12, "accent"),
  ]),
  S("interrupteur-ouvert", "Interrupteur ouvert", "electricite", [
    line(10, 62, 38, 62, "stroke", 2),
    line(62, 62, 90, 62, "stroke", 2),
    circle(38, 62, 4, "stroke", 1.6),
    circle(62, 62, 4, "stroke", 1.6),
    line(38, 62, 60, 34, "stroke", 2.4),
  ]),
  S("interrupteur-ferme", "Interrupteur fermé", "electricite", [
    line(10, 62, 38, 62, "stroke", 2),
    line(62, 62, 90, 62, "stroke", 2),
    circle(38, 62, 4, "stroke", 1.6),
    circle(62, 62, 4, "stroke", 1.6),
    line(38, 62, 62, 62, "stroke", 2.4),
  ]),
  S("lampe", "Lampe", "electricite", [
    line(10, 50, 30, 50, "stroke", 2),
    line(70, 50, 90, 50, "stroke", 2),
    circle(50, 50, 20, "stroke", 2),
    line(36, 36, 64, 64, "accent", 1.6),
    line(64, 36, 36, 64, "accent", 1.6),
  ]),
  S("condensateur", "Condensateur", "electricite", [
    line(10, 50, 44, 50, "stroke", 2),
    line(44, 30, 44, 70, "stroke", 3),
    line(56, 30, 56, 70, "stroke", 3),
    line(56, 50, 90, 50, "stroke", 2),
  ]),
  S("moteur", "Moteur", "electricite", [
    line(10, 50, 30, 50, "stroke", 2),
    line(70, 50, 90, 50, "stroke", 2),
    circle(50, 50, 20, "stroke", 2),
    label(42, 58, "M", 15, "accent"),
  ]),
  S("fil", "Fil de connexion", "electricite", [line(8, 50, 92, 50, "stroke", 2.4)]),

  /* -------------------------------- Chimie -------------------------------- */
  S("becher", "Bécher", "chimie", [
    path("M28 18 L28 72 Q28 86 42 86 L58 86 Q72 86 72 72 L72 18", "stroke", 2),
    line(26, 18, 74, 18, "stroke", 2),
    path("M30 58 L70 58", "fill", 0),
    line(30, 58, 70, 58, "accent", 1.6),
  ]),
  S("erlenmeyer", "Erlenmeyer", "chimie", [
    path("M42 16 L42 42 L26 78 Q24 86 34 86 L66 86 Q76 86 74 78 L58 42 L58 16", "stroke", 2),
    line(40, 16, 60, 16, "stroke", 2),
    line(34, 72, 66, 72, "accent", 1.6),
  ]),
  S("eprouvette", "Éprouvette", "chimie", [
    path("M38 14 L38 74 Q38 86 50 86 Q62 86 62 74 L62 14", "stroke", 2),
    line(36, 14, 64, 14, "stroke", 2),
    line(38, 60, 62, 60, "accent", 1.6),
  ]),
  S("ballon", "Ballon à col", "chimie", [
    circle(50, 58, 26, "stroke", 2),
    rect(44, 12, 12, 20, "stroke", 2, 0),
    line(44, 12, 56, 12, "stroke", 2),
    path("M30 66 Q50 78 70 66", "accent", 1.6),
  ]),
  S("thermometre", "Thermomètre", "chimie", [
    rect(44, 10, 12, 50, "stroke", 6),
    circle(50, 74, 12, "stroke", 2),
    line(50, 66, 50, 30, "accent", 1.6),
  ]),
  S("molecule-h2o", "Molécule H₂O", "chimie", [
    line(44, 42, 34, 34, "stroke", 1.6),
    line(56, 42, 66, 34, "stroke", 1.6),
    circle(50, 52, 15, "stroke", 2),
    circle(28, 30, 9, "fill", 2),
    circle(28, 30, 9, "stroke", 2),
    circle(72, 30, 9, "fill", 2),
    circle(72, 30, 9, "stroke", 2),
  ]),
  S("molecule-co2", "Molécule CO₂", "chimie", [
    line(26, 46, 74, 46, "stroke", 1.6),
    line(26, 54, 74, 54, "stroke", 1.6),
    circle(50, 50, 13, "stroke", 2),
    circle(20, 50, 10, "fill", 2),
    circle(20, 50, 10, "stroke", 2),
    circle(80, 50, 10, "fill", 2),
    circle(80, 50, 10, "stroke", 2),
  ]),
  S("atome", "Atome", "chimie", [
    circle(50, 50, 8, "fill", 2),
    circle(50, 50, 8, "stroke", 2),
    ellipse(50, 50, 38, 16, "muted", 1.4),
    ellipse(50, 50, 16, 38, "muted", 1.4),
  ]),

  /* --------------------------------- SVT --------------------------------- */
  S("cellule-animale", "Cellule animale", "svt", [
    circle(50, 50, 34, "fill", 2),
    circle(50, 50, 34, "stroke", 2),
    circle(44, 44, 11, "stroke", 1.8),
    circle(62, 62, 5, "muted", 1.4),
    circle(36, 64, 4, "muted", 1.4),
  ]),
  S("cellule-vegetale", "Cellule végétale", "svt", [
    rect(12, 24, 76, 52, "stroke", 4),
    rect(17, 29, 66, 42, "stroke", 2, 2),
    circle(42, 48, 9, "stroke", 1.8),
    ellipse(64, 42, 9, 5, "accent", 1.6),
    ellipse(64, 58, 9, 5, "accent", 1.6),
  ]),
  S("feuille", "Feuille", "svt", [
    path("M50 10 C82 30 82 70 50 90 C18 70 18 30 50 10 Z", "fill", 2),
    path("M50 10 C82 30 82 70 50 90 C18 70 18 30 50 10 Z", "stroke", 2),
    line(50, 18, 50, 86, "muted", 1.4),
    line(50, 44, 30, 34, "muted", 1.2),
    line(50, 60, 70, 50, "muted", 1.2),
  ]),
  S("coeur", "Cœur", "svt", [
    path("M50 86 C20 64 16 42 30 32 C40 24 50 32 50 40 C50 32 60 24 70 32 C84 42 80 64 50 86 Z", "fill", 2),
    path("M50 86 C20 64 16 42 30 32 C40 24 50 32 50 40 C50 32 60 24 70 32 C84 42 80 64 50 86 Z", "stroke", 2),
    line(40, 26, 40, 12, "muted", 1.6),
    line(62, 26, 62, 12, "muted", 1.6),
  ]),
  S("cladogramme", "Arbre de parenté", "svt", [
    line(16, 88, 16, 30, "stroke", 2),
    line(16, 30, 50, 30, "stroke", 2),
    line(16, 56, 42, 56, "stroke", 2),
    line(16, 74, 34, 74, "stroke", 2),
    line(50, 30, 50, 16, "stroke", 2),
    line(50, 30, 80, 30, "stroke", 2),
    circle(50, 16, 4, "accent", 1.4),
    circle(80, 30, 4, "accent", 1.4),
    circle(42, 56, 4, "accent", 1.4),
    circle(34, 74, 4, "accent", 1.4),
  ]),
  S("cycle", "Cycle", "svt", [
    path("M50 12 A38 38 0 0 1 88 50", "stroke", 2),
    path("M50 88 A38 38 0 0 1 12 50", "stroke", 2),
    arrowHead(88, 50, 0.2, 1, "stroke"),
    arrowHead(12, 50, -0.2, -1, "stroke"),
  ]),
  S("adn", "ADN", "svt", [
    path("M34 8 C66 28 34 48 66 68 C78 76 72 86 66 92", "stroke", 2),
    path("M66 8 C34 28 66 48 34 68 C22 76 28 86 34 92", "stroke", 2),
    ...[16, 32, 48, 64].map((y) => line(40, y, 60, y, "muted", 1.2)),
  ]),

  /* ------------------------------ Technologie ----------------------------- */
  S("engrenage", "Engrenage", "technologie", [
    ...gearTeeth,
    circle(50, 50, 30, "stroke", 2),
    circle(50, 50, 10, "stroke", 2),
  ]),
  S("came", "Came", "technologie", [
    circle(50, 52, 26, "stroke", 2),
    ellipse(50, 40, 16, 11, "fill", 2),
    ellipse(50, 40, 16, 11, "stroke", 1.6),
    circle(50, 52, 3, "accent", 1.4),
  ]),
  S("bielle-manivelle", "Bielle-manivelle", "technologie", [
    circle(28, 52, 16, "stroke", 2),
    circle(28, 52, 4, "accent", 1.4),
    line(28, 52, 64, 36, "stroke", 2.6),
    rect(60, 26, 26, 20, "stroke", 3),
    line(64, 36, 60, 36, "stroke", 2),
    line(24, 68, 92, 68, "muted", 1.2),
  ]),
  S("roulement", "Roulement", "technologie", [
    circle(50, 50, 32, "stroke", 2),
    circle(50, 50, 13, "stroke", 2),
    ...Array.from({ length: 6 }, (_, i) => {
      const a = (i * Math.PI * 2) / 6;
      return circle(50 + Math.cos(a) * 22, 50 + Math.sin(a) * 22, 5, "fill", 1.4);
    }),
  ]),
  S("ecrou", "Écrou", "technologie", [
    poly(
      [
        [50, 16],
        [80, 33],
        [80, 67],
        [50, 84],
        [20, 67],
        [20, 33],
      ],
      "stroke",
      true,
      2.4,
    ),
    circle(50, 50, 14, "stroke", 2),
  ]),
  S("courroie", "Courroie", "technologie", [
    circle(30, 50, 18, "stroke", 2),
    circle(70, 50, 18, "stroke", 2),
    line(30, 32, 70, 32, "accent", 1.8),
    line(30, 68, 70, 68, "accent", 1.8),
  ]),
];

export const SCIENCE_BY_ID = Object.fromEntries(SCIENCE_SYMBOLS.map((s) => [s.id, s]));

export function scienceSymbol(id) {
  return SCIENCE_BY_ID[id] || SCIENCE_BY_ID["lentille-convergente"];
}

/** Recherche insensible aux accents et à la casse, filtrable par matière. */
export function searchScienceSymbols(query = "", category = "all") {
  const norm = (value) =>
    String(value || "")
      .toLowerCase()
      .normalize("NFD")
      .replace(/[\u0300-\u036f]/g, "");
  const needle = norm(query).trim();
  return SCIENCE_SYMBOLS.filter((symbol) => {
    if (category !== "all" && symbol.cat !== category) return false;
    if (!needle) return true;
    return norm(symbol.label).includes(needle) || norm(symbol.id).includes(needle);
  });
}