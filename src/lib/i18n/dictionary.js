export const LANGS = [
  { id: "fr", label: "Français", short: "FR" },
  { id: "en", label: "English", short: "EN" },
];

/**
 * Chaînes d'interface (navigation, accueil, réglages, assistant).
 * Le contenu éditorial des pages vit dans src/lib/siteContent.js, déjà bilingue.
 */
const fr = {
  "nav.create": "Créer",
  "nav.features": "Fonctionnalités",
  "nav.tools": "Outils",
  "nav.templates": "Modèles",
  "nav.discover": "Découvrir",
  "nav.help": "Aide",
  "nav.about": "À propos",
  "nav.space": "Mon espace",
  "nav.login": "Connexion",
  "nav.register": "Créer un compte",
  "nav.try": "Essayer VDCrafts",
  "nav.menu": "Menu",
  "nav.language": "Langue",
  "nav.close": "Fermer",

  "footer.tagline":
    "Plateforme de création visuelle et interactive : cartes, schémas, graphiques, frises et présentations animées, pour tous les publics.",
  "footer.product": "Produit",
  "footer.resources": "Ressources",
  "footer.legal": "Informations",
  "footer.privacy": "Confidentialité",
  "footer.terms": "Mentions légales",
  "footer.data": "Sources cartographiques",
  "footer.dataText": "Natural Earth (domaine public) · IGN (licence ouverte) · fonds importables GeoJSON et SVG.",
  "footer.rights": "Les créations restent votre propriété.",
  "footer.theme": "Thème clair et sombre au choix.",

  "common.guest": "Essayer sans compte",
  "common.freeAccount": "Créer un compte gratuit",
  "common.or": "ou",
  "common.available": "Disponible",
  "common.soon": "En préparation",
  "common.learnMore": "En savoir plus",
  "common.search": "Rechercher",
  "common.cancel": "Annuler",
  "common.save": "Enregistrer",
  "common.delete": "Supprimer",
  "common.restore": "Restaurer",
  "common.loading": "Chargement…",
  "common.all": "Tout",
  "common.back": "Retour",
  "common.open": "Ouvrir",
  "common.start": "Commencer",

  "try.title": "Essayer VDCrafts",
  "try.text": "Choisissez la manière de commencer. Aucune carte bancaire n'est demandée.",
  "try.guest": "Mode invité",
  "try.guestHint": "L'éditeur s'ouvre tout de suite, sans compte.",
  "try.account": "Compte gratuit",
  "try.accountHint": "Vos supports sont enregistrés dans Mon espace.",
  "try.continue": "Continuer vers mon espace",

  "home.badge": "Création visuelle et interactive",
  "home.title": "Créez, animez et donnez vie à vos idées.",
  "home.devise": "Where ideas come to life.",
  "home.text":
    "VDCrafts réunit un éditeur vectoriel, des fonds de cartes réels, des graphiques, des schémas et un mode présentation. Pas de code, pas de logiciel à installer : une idée suffit.",
  "home.trust": "Mode invité disponible · Thème clair et sombre · Export PNG, JPEG, PDF, SVG",
  "home.categories.eyebrow": "Types de supports",
  "home.categories.title": "Ce que VDCrafts permet réellement de créer.",
  "home.categories.text": "Chaque type ci-dessous s'ouvre dans le même éditeur et peut mélanger les autres.",
  "home.demo.eyebrow": "Démonstrations",
  "home.demo.title": "Des supports qui bougent, pas des images figées.",
  "home.demo.text": "Trois exemples courts construits avec les outils de l'éditeur.",
  "home.editor.eyebrow": "L'éditeur",
  "home.editor.title": "Un espace de travail unique, du croquis à la présentation.",
  "home.editor.text":
    "Calques, pages, figurés, interactions et animations cohabitent dans le même document. Tout reste modifiable après l'export.",
  "home.templates.eyebrow": "Modèles",
  "home.templates.title": "Partez d'une base vide, jamais d'un support prérempli.",
  "home.templates.text": "Les modèles ne contiennent que le fond nécessaire et un titre modifiable.",
  "home.features.eyebrow": "Fonctionnalités",
  "home.features.title": "Les outils qui font la différence.",
  "home.audiences.eyebrow": "Pour qui",
  "home.audiences.title": "Un outil, tous les publics.",
  "home.audiences.text": "Aucune compétence graphique n'est demandée, et l'assistant reste facultatif.",
  "home.faq.eyebrow": "Questions fréquentes",
  "home.faq.title": "Les réponses aux questions les plus courantes.",
  "home.faq.all": "Voir toute l'aide",
  "home.cta.title": "Votre prochaine idée mérite mieux qu'une page blanche.",
  "home.cta.text": "Commencez maintenant, sans compte, ou créez un espace pour retrouver vos supports.",

  "faq.searchPlaceholder": "Rechercher une question (carte, export, compte…)",
  "faq.noResult": "Aucune réponse enregistrée ne correspond. Reformulez avec un mot plus simple.",
  "faq.recorded": "Réponse enregistrée",
  "faq.results": "résultat(s)",
  "faq.categories": "Catégories",
  "faq.askTeam": "Écrire à l'équipe",
  "faq.count": "questions enregistrées",

  "assistant.welcome":
    "Bonjour ! Je suis {name}, l'assistant VDCrafts. Je peux vous aider à créer un support, à trouver un outil ou à vous repérer dans le site.",
  "assistant.recorded": "Réponse enregistrée · sans appel à l'IA",
  "assistant.placeholder": "Écrivez votre question…",
  "assistant.send": "Envoyer la question",
  "assistant.suggestions": "Suggestions pour cette page",
  "assistant.error": "La réponse n'a pas pu être générée. Réessayez dans un instant.",
  "assistant.fallback":
    "Je n'ai pas de réponse enregistrée pour cette question. Vous pouvez écrire à l'équipe depuis la page contact.",
  "assistant.settings": "Préférences de l'assistant",
  "assistant.enter": "Entrée pour envoyer · Maj+Entrée pour un retour à la ligne",
};

const en = {
  "nav.create": "Create",
  "nav.features": "Features",
  "nav.tools": "Tools",
  "nav.templates": "Templates",
  "nav.discover": "Discover",
  "nav.help": "Help",
  "nav.about": "About",
  "nav.space": "My space",
  "nav.login": "Sign in",
  "nav.register": "Create account",
  "nav.try": "Try VDCrafts",
  "nav.menu": "Menu",
  "nav.language": "Language",
  "nav.close": "Close",

  "footer.tagline":
    "A visual and interactive creation platform: maps, diagrams, charts, timelines and animated presentations, for everyone.",
  "footer.product": "Product",
  "footer.resources": "Resources",
  "footer.legal": "Information",
  "footer.privacy": "Privacy",
  "footer.terms": "Legal notice",
  "footer.data": "Map data sources",
  "footer.dataText": "Natural Earth (public domain) · IGN (open licence) · GeoJSON and SVG imports.",
  "footer.rights": "Your creations remain yours.",
  "footer.theme": "Light and dark themes available.",

  "common.guest": "Try without an account",
  "common.freeAccount": "Create a free account",
  "common.or": "or",
  "common.available": "Available",
  "common.soon": "In preparation",
  "common.learnMore": "Learn more",
  "common.search": "Search",
  "common.cancel": "Cancel",
  "common.save": "Save",
  "common.delete": "Delete",
  "common.restore": "Restore",
  "common.loading": "Loading…",
  "common.all": "All",
  "common.back": "Back",
  "common.open": "Open",
  "common.start": "Get started",

  "try.title": "Try VDCrafts",
  "try.text": "Choose how to start. No payment card is required.",
  "try.guest": "Guest mode",
  "try.guestHint": "The editor opens immediately, no account needed.",
  "try.account": "Free account",
  "try.accountHint": "Your work is saved in My space.",
  "try.continue": "Continue to my space",

  "home.badge": "Visual and interactive creation",
  "home.title": "Create, animate and bring your ideas to life.",
  "home.devise": "Where ideas come to life.",
  "home.text":
    "VDCrafts brings together a vector editor, real map backgrounds, charts, diagrams and a presentation mode. No code, nothing to install: an idea is enough.",
  "home.trust": "Guest mode available · Light and dark themes · PNG, JPEG, PDF, SVG export",
  "home.categories.eyebrow": "Content types",
  "home.categories.title": "What VDCrafts actually lets you create.",
  "home.categories.text": "Every type below opens in the same editor, and you can mix them.",
  "home.demo.eyebrow": "Demos",
  "home.demo.title": "Content that moves, not static pictures.",
  "home.demo.text": "Three short examples built with the editor's own tools.",
  "home.editor.eyebrow": "The editor",
  "home.editor.title": "One workspace, from sketch to presentation.",
  "home.editor.text":
    "Layers, pages, symbols, interactions and animations live in the same document. Everything stays editable after export.",
  "home.templates.eyebrow": "Templates",
  "home.templates.title": "Start from a blank base, never a pre-filled file.",
  "home.templates.text": "Templates only contain the background they need and an editable title.",
  "home.features.eyebrow": "Features",
  "home.features.title": "The tools that make the difference.",
  "home.audiences.eyebrow": "Who it's for",
  "home.audiences.title": "One tool, every audience.",
  "home.audiences.text": "No design skills required, and the assistant stays optional.",
  "home.faq.eyebrow": "Frequently asked",
  "home.faq.title": "Answers to the most common questions.",
  "home.faq.all": "Browse all help",
  "home.cta.title": "Your next idea deserves more than a blank page.",
  "home.cta.text": "Start now without an account, or create a space to keep your work.",

  "faq.searchPlaceholder": "Search a question (map, export, account…)",
  "faq.noResult": "No recorded answer matches. Try a simpler word.",
  "faq.recorded": "Recorded answer",
  "faq.results": "result(s)",
  "faq.categories": "Categories",
  "faq.askTeam": "Contact the team",
  "faq.count": "recorded questions",

  "assistant.welcome":
    "Hello! I'm {name}, the VDCrafts assistant. I can help you create content, find a tool or navigate the site.",
  "assistant.recorded": "Recorded answer · no AI call",
  "assistant.placeholder": "Type your question…",
  "assistant.send": "Send question",
  "assistant.suggestions": "Suggestions for this page",
  "assistant.error": "The answer could not be generated. Please try again shortly.",
  "assistant.fallback":
    "I have no recorded answer for this question. You can reach the team from the contact page.",
  "assistant.settings": "Assistant preferences",
  "assistant.enter": "Enter to send · Shift+Enter for a new line",
};

export const DICTIONARY = { fr, en };

export function translate(lang, key, vars) {
  const table = DICTIONARY[lang] || DICTIONARY.fr;
  let value = table[key] ?? DICTIONARY.fr[key] ?? key;
  if (vars) {
    for (const [name, replacement] of Object.entries(vars)) {
      value = value.replace(new RegExp(`\\{${name}\\}`, "g"), replacement);
    }
  }
  return value;
}