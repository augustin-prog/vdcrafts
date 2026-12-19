// Server-side identity verification for the Supabase migration.
// Intentionally independent of the Base44 SDK and not wired into the live app.
// Auth verifies identity; application privileges must be read from trusted profiles.
const PROJECT_URL = /^https:\/\/[a-z0-9]+\.supabase\.co$(?![\s\S])/;
const PUBLIC_KEY = /^sb_publishable_[a-zA-Z0-9_-]{16,}$(?![\s\S])/;
const JWT = /^Bearer ([A-Za-z0-9_-]+\.[A-Za-z0-9_-]+\.[A-Za-z0-9_-]+)$(?![\s\S])/i;
const UUID = /^[0-9a-f]{8}-(?:[0-9a-f]{4}-){3}[0-9a-f]{12}$(?![\s\S])/i;

function unavailable(status = 503) {
  return Object.assign(new Error("Authentication service unavailable"), { status, code: "AUTH_UNAVAILABLE" });
}

export function parseSupabaseBearer(authorization) {
  if (typeof authorization !== "string" || authorization.length > 16384 || /[\r\n]/.test(authorization)) return null;
  return JWT.exec(authorization)?.[1] ?? null;
}

export function assertSupabaseAuthConfig(config) {
  const { url, publishableKey } = config ?? {};
  if (typeof url !== "string" || !PROJECT_URL.test(url) ||
      typeof publishableKey !== "string" || !PUBLIC_KEY.test(publishableKey)) {
    throw unavailable();
  }
  return { url, publishableKey };
}

/**
 * Resolve a verified, confirmed non-anonymous identity through Supabase Auth.
 * Returns null for absent/invalid credentials, and throws for service outages.
 * Never decodes unverified JWT claims, trusts user_metadata for roles, persists
 * the token, follows redirects, nor sends it outside the configured project.
 */
export async function verifySupabaseUser(authorization, config, fetchImpl = globalThis.fetch) {
  const token = parseSupabaseBearer(authorization);
  if (!token) return null;
  const { url, publishableKey } = assertSupabaseAuthConfig(config);
  let response;
  try {
    response = await fetchImpl(url + "/auth/v1/user", {
      method: "GET",
      headers: { apikey: publishableKey, Authorization: "Bearer " + token, Accept: "application/json" },
      cache: "no-store",
      credentials: "omit",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
    });
  } catch {
    throw unavailable();
  }
  if (response.status === 401 || response.status === 403) return null;
  if (!response.ok) throw unavailable(response.status === 429 ? 429 : 503);
  let user;
  try {
    user = await response.json();
  } catch {
    throw unavailable();
  }
  if (user?.is_anonymous === true) return null;
  if (!user || typeof user.id !== "string" || !UUID.test(user.id) ||
      typeof user.email !== "string" || !user.email.includes("@")) {
    throw unavailable();
  }
  if (typeof user.email_confirmed_at !== "string" ||
      !Number.isFinite(Date.parse(user.email_confirmed_at))) return null;
  return Object.freeze({ id: user.id, email: user.email });
}
