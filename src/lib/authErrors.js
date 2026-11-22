// Le service d'authentification répond avec plusieurs formes d'erreur :
//   { error: { code, message } }        (connexion, envoi de code)
//   { detail: "Invalid email or password" }
//   { detail: [{ msg: "..." }] }        (validation, code 422)
//   { error_type, message, detail }
// Cette fonction en tire une seule phrase lisible. Sans cela, une erreur de
// validation affichait « [object Object] » ou un objet brut à l'écran.
const usable = (value) => {
  if (typeof value !== "string") return null;
  const text = value.trim();
  if (!text || text === "[object Object]" || text.startsWith("{") || text.startsWith("[")) return null;
  return text;
};

const fromList = (list) => {
  if (!Array.isArray(list) || !list.length) return null;
  for (const item of list) {
    const text = usable(item?.msg) || usable(item?.message) || usable(item);
    if (text) return text;
  }
  return null;
};

export function authErrorText(err, fallback = "Une erreur est survenue. Réessayez.") {
  const body = err?.data && typeof err.data === "object" ? err.data : err;
  return (
    usable(body?.error?.message) ||
    usable(body?.message) ||
    fromList(body?.detail) ||
    usable(body?.detail) ||
    fromList(body?.errors) ||
    usable(err?.message) ||
    fallback
  );
}

// Compte créé mais adresse jamais confirmée : la connexion est refusée tant que
// le code à 6 chiffres n'a pas été saisi.
export const isEmailNotVerified = (text) => /verify your email|not verified|email.{0,10}unverified/i.test(text || "");

// L'adresse est déjà enregistrée : renvoyer le code ou se connecter.
export const isExistingAccount = (text) =>
  /already (?:exists|registered|in use|taken)|user.{0,12}exists|account.{0,12}exists|email.{0,20}exists/i.test(text || "");

// Le service refuse l'envoi (domaine qui ne reçoit pas de courrier, adresse mal saisie).
export const isUndeliverable = (text) => /undeliverable|can'?t receive mail|invalid.{0,10}(?:email|domain)/i.test(text || "");