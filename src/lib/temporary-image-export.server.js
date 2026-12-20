// Temporary migration tool. No file identifier may come from an HTTP caller.
// The deployment secret contains the exact URI and expiration; only matching
// fingerprints are accepted. Remove this module after the backup is recovered.

const MAX_WINDOW_MS = 2 * 60 * 60 * 1000;
const LINK_LIFETIME_SECONDS = 60;
const LEGACY_ID = /^[a-f0-9]{24}$/;
const PRIVATE_IMAGE_URI = /^mp\/private\/[a-f0-9]{24}\/app-users\/[a-f0-9]{24}\/[a-zA-Z0-9_-]+\.(?:jpg|jpeg|png|webp)$/;
const UTC_DATE = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(?:\.\d{3})?Z$/;
const EXPECTED = Object.freeze({
  admin: "e28eff06ecb375841ad5d556b4536b0d0ea61197a094f29354e5294c750d4f6f",
  file: "c8833598a99dec571b220a576f27aad3f280cd2906b64227205e76b24065bf7b",
});

async function hash(value) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(value));
  return Array.from(new Uint8Array(digest), byte => byte.toString(16).padStart(2, "0")).join("");
}

function forbidden() {
  return Object.assign(new Error("Temporary export unavailable"), { status: 403, code: "MIGRATION_EXPORT_UNAVAILABLE" });
}

function failed() {
  return Object.assign(new Error("Temporary download failed"), { status: 503, code: "MIGRATION_DOWNLOAD_FAILED" });
}

// expected and now are injectable solely for offline tests; the live wrapper
// passes neither and never accepts values from the caller.
export async function allowedTemporaryImageExport(user, rawConfig, now = Date.now(), expected = EXPECTED) {
  if (user?.role !== "admin" || typeof user.id !== "string" ||
      !LEGACY_ID.test(user.id) || await hash(user.id) !== expected.admin) return null;
  if (typeof rawConfig !== "string" || rawConfig.length > 1024) return null;
  let config;
  try { config = JSON.parse(rawConfig); } catch { return null; }
  if (!config || Array.isArray(config) || typeof config !== "object" ||
      Object.keys(config).length !== 2 ||
      typeof config.fileUri !== "string" || !PRIVATE_IMAGE_URI.test(config.fileUri) ||
      typeof config.expiresAt !== "string" || !UTC_DATE.test(config.expiresAt) ||
      !Number.isFinite(now)) return null;
  const deadline = Date.parse(config.expiresAt);
  if (!Number.isFinite(deadline) || deadline - now < LINK_LIFETIME_SECONDS * 1000 ||
      deadline - now > MAX_WINDOW_MS || await hash(config.fileUri) !== expected.file) return null;
  return { fileUri: config.fileUri, deadline };
}

export async function temporaryImageLink(user, rawConfig, sign, clock = Date.now, expected = EXPECTED) {
  const config = await allowedTemporaryImageExport(user, rawConfig, clock(), expected);
  if (!config) throw forbidden();
  try {
    // Don't expose the URI or provider exception to clients or app logs.
    const result = await sign({ file_uri: config.fileUri, expires_in: LINK_LIFETIME_SECONDS });
    const signed = result?.signed_url;
    if (typeof signed !== "string" || signed.length > 8192) throw failed();
    const url = new URL(signed);
    if (url.protocol !== "https:" || !url.hostname || url.username || url.password ||
        url.port || !url.search || url.hash) throw failed();
    if (config.deadline - clock() < LINK_LIFETIME_SECONDS * 1000) throw failed();
    return { signedUrl: signed };
  } catch {
    throw failed();
  }
}
