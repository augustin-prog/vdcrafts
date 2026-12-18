/**
 * Minimal, local export of historical account IDs for migration.
 * The input is the already-authorized admin overview; this module does not fetch data.
 * Fail closed on ambiguous or incomplete account identities.
 */
export function buildLegacyIdentityExport(users) {
  if (!Array.isArray(users) || users.length === 0) {
    throw new Error("No accounts available for export.");
  }
  const ids = new Set();
  const emails = new Set();
  const accounts = users.map((user) => {
    const id = typeof user?.id === "string" ? user.id.trim() : "";
    const email = typeof user?.email === "string" ? user.email.trim() : "";
    const normalizedEmail = email.toLowerCase();
    if (!id || !email || !email.includes("@") || ids.has(id) || emails.has(normalizedEmail)) {
      throw new Error("Incomplete or ambiguous account identity.");
    }
    ids.add(id);
    emails.add(normalizedEmail);
    return { legacy_id: id, email };
  });
  return { version: 1, count: accounts.length, accounts };
}
