// Isolated server-only migration module. Never import into browser code.
// No generic privileged query API is exposed to callers.
import { assertSupabaseAuthConfig, verifySupabaseUser } from "./supabase-auth.server.js";

const SECRET_KEY = /^sb_secret_[a-zA-Z0-9_-]{16,}$(?![\s\S])/;
const PROJECT_ID = /^[a-zA-Z0-9_-]{1,80}$(?![\s\S])/;
const PROJECT_SUMMARY = "id,owner_id,title,description,subject,level,chapter,folder,page_count,cover_color,share_mode,allow_copy,favorite,tags,deleted_at,created_date,updated_date";
const PROJECT_DETAIL = PROJECT_SUMMARY + ",content,share_token,share_expires_at,share_viewers,content_bytes";

function error(code, status, message) {
  return Object.assign(new Error(message), { code, status });
}
const unavailable = () => error("DATA_UNAVAILABLE", 503, "Data service unavailable");
const denied = () => error("FORBIDDEN", 403, "Access denied");
const invalid = () => error("INVALID_INPUT", 400, "Invalid input");

function serverConfig(config) {
  const { url, publishableKey } = assertSupabaseAuthConfig(config);
  if (typeof config.secretKey !== "string" || !SECRET_KEY.test(config.secretKey)) throw unavailable();
  return { url, publishableKey, secretKey: config.secretKey };
}

// Requests are constructed only here, from fixed table/field names and validated
// filters. User bearers are sent only to Auth, never to the privileged Data API.
async function readRows(config, table, params, fetchImpl) {
  const url = new URL(config.url + "/rest/v1/" + table);
  url.search = new URLSearchParams(params).toString();
  try {
    const response = await fetchImpl(url.toString(), {
      method: "GET",
      headers: { apikey: config.secretKey, Accept: "application/json" },
      redirect: "error", cache: "no-store", credentials: "omit",
      signal: AbortSignal.timeout(8000),
    });
    if (!response.ok) throw unavailable();
    const rows = await response.json();
    if (!Array.isArray(rows)) throw unavailable();
    return rows;
  } catch {
    // Don't expose the upstream error body, request details or credentials.
    throw unavailable();
  }
}

function projectRecord(row, userId, id, fields) {
  // Never authorize via the historical created_by_id or via the caller's role.
  if (!row || row.owner_id !== userId ||
      typeof row.id !== "string" || !PROJECT_ID.test(row.id) ||
      (id !== undefined && row.id !== id)) throw unavailable();
  return Object.fromEntries(fields.split(',').filter(field => Object.hasOwn(row, field)).map(field => [field, row[field]]));
}

/**
 * Authenticates a request, resolves the current app profile and returns only
 * owner-scoped project reads. Server callers must still set no-store headers.
 * All privileges are checked anew for each context; no cross-request cache.
 * No sharing, writes, admin project browsing, entitlements or storage yet.
 */
export async function createSupabaseProjectReader(authorization, config, fetchImpl = globalThis.fetch) {
  const identity = await verifySupabaseUser(authorization, config, fetchImpl);
  if (!identity) throw error("UNAUTHORIZED", 401, "Authentication required");

  const trusted = serverConfig(config);
  const profiles = await readRows(trusted, "profiles", {
    select: "id,role,full_name", id: "eq." + identity.id, limit: "2",
  }, fetchImpl);
  if (profiles.length === 0) throw denied();
  const profile = profiles[0];
  if (profiles.length !== 1 || profile?.id !== identity.id ||
      !["user", "admin"].includes(profile.role) ||
      (profile.full_name !== null && typeof profile.full_name !== "string")) throw unavailable();

  const user = Object.freeze({ id: identity.id, email: identity.email, role: profile.role, full_name: profile.full_name });
  return Object.freeze({
    user,
    async getOwnedProject(id) {
      if (typeof id !== "string" || !PROJECT_ID.test(id)) throw invalid();
      const rows = await readRows(trusted, "projects", {
        select: PROJECT_DETAIL, id: "eq." + id, owner_id: "eq." + user.id, limit: "2",
      }, fetchImpl);
      // A nonexistent or foreign project produces the same result.
      if (rows.length === 0) throw denied();
      if (rows.length !== 1) throw unavailable();
      return projectRecord(rows[0], user.id, id, PROJECT_DETAIL);
    },
    async listOwnedProjects(options = {}) {
      if (!options || typeof options !== 'object' || Array.isArray(options)) throw invalid();
      const { skip = 0, limit = 100 } = options;
      if (!Number.isSafeInteger(skip) || skip < 0 || skip > 100000 ||
          !Number.isSafeInteger(limit) || limit < 1 || limit > 100) throw invalid();
      const rows = await readRows(trusted, "projects", {
        select: PROJECT_SUMMARY, owner_id: "eq." + user.id,
        order: "updated_date.desc,id.asc", offset: String(skip), limit: String(limit),
      }, fetchImpl);
      if (rows.length > limit) throw unavailable();
      const seen = new Set();
      return rows.map(row => {
        const project = projectRecord(row, user.id, undefined, PROJECT_SUMMARY);
        if (seen.has(project.id)) throw unavailable();
        seen.add(project.id);
        return project;
      });
    },
  });
}
