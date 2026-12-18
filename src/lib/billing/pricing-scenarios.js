/** Draft product proposals only. Never use these for entitlements or charges. */
export const DRAFT_PERIODS = Object.freeze({ monthly: 1, semiannual: 6, annual: 12 });

const scenario = (id, fr, en, pro, expert) => Object.freeze({
  id, fr, en, pro: Object.freeze(pro), expert: Object.freeze(expert),
});
export const PRICING_SCENARIOS = Object.freeze([
  scenario("balanced", "Équilibrée", "Balanced", [299, 279, 249], [699, 649, 599]),
  scenario("accessible", "Très accessible", "Very affordable", [299, 279, 249], [599, 549, 499]),
  scenario("higher", "Plus haut de gamme", "Higher-end", [399, 349, 299], [899, 799, 699]),
  scenario("round", "Prix ronds", "Round prices", [300, 275, 250], [700, 650, 600]),
]);

export function draftPrice(scenarioId, tier, period) {
  const s = PRICING_SCENARIOS.find(option => option.id === scenarioId);
  if (!s || (tier !== "pro" && tier !== "expert") || !Object.hasOwn(DRAFT_PERIODS, period)) return null;
  const months = DRAFT_PERIODS[period];
  const cents = s[tier][months === 1 ? 0 : months === 6 ? 1 : 2];
  const full = s[tier][0] * months;
  const totalCents = cents * months;
  return { months, monthlyEquivalentCents: cents, totalCents, savingsCents: full - totalCents, discountPercent: Math.round((1 - totalCents / full) * 100) };
}

// Each row describes incremental future scope, never removes currently free features.
// The roadmap's Connect innovation was explicitly abandoned and is excluded.
const innovation = (id, fr, en, state, free, pro, expert) => Object.freeze({id, fr, en, state, levels: Object.freeze([Object.freeze(free), Object.freeze(pro), Object.freeze(expert)])});
export const DRAFT_INNOVATIONS = Object.freeze([
  innovation("scale","Scale — échelle","Scale — scale","v1",["Échelles et mesures essentielles","Core scale and measurement"],["Outils de précision avancés","Advanced precision tools"],["Idem Pro","Same as Pro"]),
  innovation("check","Check — diagnostic","Check — diagnostics","v1",["Diagnostic local de cohérence","Local consistency checks"],["Contrôles avancés et rapports","Advanced checks and reports"],["Contrôles par lots (sans certification)","Batch checks (no certification)"]),
  innovation("quiz","Quiz — exercices","Quiz — exercises","v1",["Création, lecture et correction de base","Basic authoring, playback and correction"],["Modèles et réglages avancés","Advanced templates and settings"],["Génération IA par lots, sous quota","Batched AI generation, quota-limited"]),
  innovation("learn","Learn — révisions","Learn — revision","v1",["Cours, fiches et quiz manuels","Lessons, notes and manual quizzes"],["Imports et générations IA, sous quota","Imports and AI generation, quota-limited"],["Documents complexes et traitement par lots","Complex documents and batch processing"]),
  innovation("transform","Transform — conversions","Transform — conversions","future",["Conversions simples sans IA","Simple non-AI conversions"],["Conversions complexes et assistées","Complex and assisted conversions"],["Conversions par lots","Batch conversions"]),
  innovation("zoom","Zoom — exploration","Zoom — exploration","future",["Navigation et niveaux simples","Basic navigation and levels"],["Parcours à niveaux multiples","Multilevel journeys"],["Idem Pro","Same as Pro"]),
  innovation("replay","Replay — reconstruction","Replay — reconstruction","future",["Lecture et étapes simples","Playback and basic steps"],["Historique avancé et réglages","Advanced history and settings"],["Reconstruction et synchronisation avancées","Advanced reconstruction and synchronization"]),
  innovation("time","Time — évolution","Time — change over time","future",["États temporels simples","Basic time states"],["Transitions et réglages avancés","Advanced transitions and settings"],["Synchronisation multipiste et images clés","Multitrack and keyframe synchronization"]),
  innovation("story","Story — narration","Story — storytelling","future",["Histoires et présentations simples","Basic stories and presentations"],["Narrations et modèles avancés","Advanced narratives and templates"],["Exports de plusieurs formats par lots","Batch multi-format exports"]),
  innovation("rules","Rules — interactions","Rules — interactions","future",["Boutons, étapes, interactions existantes","Existing buttons, steps and interactions"],["Conditions et actions avancées","Advanced conditions and actions"],["Automatisation complexe, bornée","Bounded complex automation"]),
  innovation("lab","Lab — simulations","Lab — simulations","future",["Simulations pédagogiques essentielles","Essential educational simulations"],["Simulations personnalisées bornées","Bounded custom simulations"],["Modèles plus complexes, sous limites","More complex models, with limits"]),
  innovation("video","Video — création vidéo","Video — video creation","future",["Aperçu, export découverte à étudier","Preview; trial export to explore"],["Montage simple et quota de rendu à définir","Simple editing and rendering quota TBD"],["Montage multipiste, exports avancés, crédits","Multitrack editing, advanced exports, credits"]),
  innovation("reverse","Reverse — images modifiables","Reverse — editable images","future",["Import et édition manuelle","Import and manual editing"],["Vectorisation assistée, sous quota si IA","Assisted vectorization, quota-limited if AI"],["Traitements complexes et par lots","Complex and batch processing"]),
]);
