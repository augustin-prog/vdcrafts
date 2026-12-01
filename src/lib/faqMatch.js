import { FAQ } from "./faq";

/**
 * Correspondance locale entre une question libre et la base préenregistrée.
 * Aucun appel réseau, aucun crédit d'intégration : normalisation, mots-clés
 * équivalents et recouvrement avec la question enregistrée.
 */
const STOP = new Set([
  "le", "la", "les", "un", "une", "des", "de", "du", "au", "aux", "et", "ou", "a", "à", "en", "dans",
  "pour", "par", "sur", "avec", "je", "tu", "il", "elle", "on", "nous", "vous", "ils", "que", "qui",
  "quoi", "comment", "est", "sont", "ce", "cette", "mon", "ma", "mes", "votre", "vos", "the", "a", "an",
  "of", "to", "in", "on", "for", "is", "are", "do", "does", "can", "i", "my", "your", "how", "what",
  "where", "when", "why", "it", "and", "or", "with", "from", "be", "this", "that",
]);

export function normalize(text) {
  return String(text || "")
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function tokens(text) {
  return normalize(text)
    .split(" ")
    .filter((word) => word.length > 2 && !STOP.has(word));
}

function score(entry, query, lang) {
  const q = normalize(query);
  const qTokens = tokens(query);
  if (!q || !qTokens.length) return 0;
  let total = 0;

  // Mots-clés équivalents : une expression présente vaut plus qu'un mot isolé.
  for (const phrase of entry.k[lang] || []) {
    const p = normalize(phrase);
    if (!p) continue;
    if (q.includes(p)) total += p.includes(" ") ? 4 : 2.2;
  }
  for (const phrase of entry.k[lang === "fr" ? "en" : "fr"] || []) {
    const p = normalize(phrase);
    if (p && q.includes(p)) total += 1.6;
  }

  // Recouvrement avec la question enregistrée.
  const question = tokens(entry.q[lang]);
  if (question.length) {
    const hits = question.filter((word) => qTokens.includes(word)).length;
    total += (hits / question.length) * 3;
  }
  return total;
}

/** Meilleure réponse enregistrée, ou null si aucune ne correspond vraiment. */
export function findFaqAnswer(query, lang = "fr") {
  let best = null;
  let bestScore = 0;
  for (const item of FAQ) {
    const value = score(item, query, lang);
    if (value > bestScore) {
      best = item;
      bestScore = value;
    }
  }
  return bestScore >= 2.6 ? best : null;
}

/** Questions enregistrées correspondant à une recherche libre (FAQ de la page Aide). */
export function searchFaq(query, lang = "fr") {
  const q = normalize(query);
  if (!q) return [];
  return FAQ.map((item) => ({ item, value: score(item, query, lang) }))
    .filter((row) => row.value >= 1.2)
    .sort((a, b) => b.value - a.value)
    .map((row) => row.item);
}

const PAGE_KEYS = [
  ["/dashboard", "dashboard"],
  ["/editor", "editor"],
  ["/settings", "settings"],
  ["/fonctionnalites", "features"],
  ["/outils", "tools"],
  ["/modeles", "templates"],
  ["/decouvrir", "discover"],
  ["/aide", "aide"],
  ["/guides", "aide"],
  ["/tarifs", "pricing"],
  ["/abonnement", "pricing"],
  ["/confidentialite", "privacy"],
  ["/a-propos", "about"],
  ["/p/", "shared"],
  ["/register", "accounts"],
  ["/login", "accounts"],
];

export function pageKeyFromPath(pathname = "") {
  const match = PAGE_KEYS.find(([prefix]) => pathname.startsWith(prefix));
  return match ? match[1] : "home";
}

/** Ordre de pertinence des suggestions, page par page. */
const PAGE_PRIORITY = {
  home: ["what-is", "account-needed", "first-support", "price", "maps", "mindmap"],
  editor: ["pages-layers", "animate", "interactions", "present", "shapes", "maps", "exports"],
  dashboard: ["first-support", "save", "organize", "trash", "duplicate"],
  settings: ["language", "data-delete", "privacy", "trash"],
  templates: ["blank", "format", "maps", "mindmap", "timeline", "charts"],
  tools: ["shapes", "charts", "maps", "import", "tables", "text"],
  features: ["what-is", "maps", "interactions", "present", "exports"],
  discover: ["maps", "present", "interactions", "animate"],
  aide: ["first-support", "account-needed", "exports", "share-link"],
  pricing: ["price", "account-needed", "first-support"],
  privacy: ["privacy", "share-link", "data-delete"],
  about: ["what-is", "audience", "privacy"],
  shared: ["privacy", "share-link", "data-delete"],
  accounts: ["password", "language", "assistant"],
};

/** Trois suggestions adaptées à la page courante, sans appel IA. */
export function suggestForPage(pageKey, lang = "fr", count = 3) {
  const priority = PAGE_PRIORITY[pageKey] || [];
  const rank = (item) => {
    const index = priority.indexOf(item.id);
    return index === -1 ? priority.length + 1 : index;
  };
  const pool = FAQ.filter((item) => item.pages.includes(pageKey)).sort((a, b) => rank(a) - rank(b));
  const fallback = FAQ.filter((item) => item.pages.includes("home") && !pool.includes(item)).sort((a, b) => rank(a) - rank(b));
  const picks = [];
  const seen = new Set();
  for (const item of [...pool, ...fallback]) {
    if (seen.has(item.id)) continue;
    seen.add(item.id);
    picks.push(item);
    if (picks.length === count) break;
  }
  return picks.map((item) => item.q[lang]);
}