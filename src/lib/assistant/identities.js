/**
 * Deux identités pour un seul assistant : Vizio (masculin, par défaut) et
 * Crafta (féminin). Mêmes connaissances, mêmes fonctions ; seuls le nom,
 * l'avatar, les messages d'accueil et les formulations changent.
 */
export const ASSISTANT_STORAGE_KEY = "vdcraft-assistant";
export const DEFAULT_ASSISTANT = "vizio";

const SUGGESTIONS = [
  "Comment créer un support interactif ?",
  "Quelles ressources pour le cycle 3 ?",
  "Comment fonctionne VDCrafts ?",
];

export const ASSISTANTS = {
  vizio: {
    id: "vizio",
    name: "Vizio",
    gender: "masculin",
    genderLabel: "Assistant · masculin",
    logoSrc: "/logos/vizio.png",
    tagline: "Posez votre question sur VDCrafts",
    openLabel: "Ouvrir l'assistant Vizio",
    dialogLabel: "Assistant Vizio",
    thinking: "Vizio rédige…",
    welcome:
      "Bonjour ! Je suis Vizio, l'assistant VDCrafts. Je peux vous aider à créer un support interactif, à trouver une ressource ou à vous repérer dans le site. Que souhaitez-vous faire ?",
    suggestions: SUGGESTIONS,
  },
  crafta: {
    id: "crafta",
    name: "Crafta",
    gender: "féminin",
    genderLabel: "Assistante · féminin",
    logoSrc: "/logos/crafta.png",
    tagline: "Posez votre question sur VDCrafts",
    openLabel: "Ouvrir l'assistante Crafta",
    dialogLabel: "Assistante Crafta",
    thinking: "Crafta rédige…",
    welcome:
      "Bonjour ! Je suis Crafta, l'assistante VDCrafts. Je peux vous aider à créer un support interactif, à trouver une ressource ou à vous repérer dans le site. Que souhaitez-vous faire ?",
    suggestions: SUGGESTIONS,
  },
};

export const ASSISTANT_LIST = [ASSISTANTS.vizio, ASSISTANTS.crafta];

export function resolveAssistant(id) {
  return ASSISTANTS[id] || ASSISTANTS[DEFAULT_ASSISTANT];
}