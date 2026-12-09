import { secrets } from "base44:runtime";
import { acceptsContactChallenge, contactQuotaExceeded } from "./contact-security.js";

const allowedHosts = ["vdcrafts.com", "www.vdcrafts.com", "vdcrafts.base44.app"];

export function contactSiteKey() {
  const siteKey = secrets.get("TURNSTILE_SITE_KEY");
  const secret = secrets.get("TURNSTILE_SECRET_KEY");
  return siteKey && secret ? siteKey : null;
}

export async function verifyContactChallenge(token) {
  const secret = secrets.get("TURNSTILE_SECRET_KEY");
  if (!secret || !contactSiteKey()) return { error: "Le formulaire est temporairement indisponible." };
  try {
    const response = await fetch("https://challenges.cloudflare.com/turnstile/v0/siteverify", {
      method: "POST",
      body: new URLSearchParams({ secret, response: token }),
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) return { error: "La vérification anti-robot est indisponible. Réessayez." };
    if (!acceptsContactChallenge(await response.json(), allowedHosts)) {
      return { error: "La vérification anti-robot a expiré ou a échoué. Réessayez." };
    }
    return { verified: true };
  } catch {
    return { error: "La vérification anti-robot est indisponible. Réessayez." };
  }
}

export async function checkContactQuota(entity, email) {
  const now = Date.now();
  const day = new Date(now - 86400000).toISOString();
  const hour = new Date(now - 3600000).toISOString();
  // Read only counts, never retrieve contact message bodies. Fail closed if unavailable.
  const [emailDay, globalHour, globalDay] = await Promise.all([
    entity.count({ email, created_date: { $gte: day } }),
    entity.count({ created_date: { $gte: hour } }),
    entity.count({ created_date: { $gte: day } }),
  ]);
  return !contactQuotaExceeded(emailDay, globalHour, globalDay);
}
