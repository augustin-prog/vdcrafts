import test from "node:test";
import assert from "node:assert/strict";
import { buildLegacyIdentityExport } from "../src/lib/migration-user-export.js";

test("exports only existing legacy IDs and emails", () => {
  const result = buildLegacyIdentityExport([
    { id: "legacy-1", email: "one@example.test", role: "admin", full_name: "Test", token: "secret" },
    { id: "legacy-2", email: "two@example.test", role: "user" },
  ]);
  assert.deepEqual(result, { version: 1, count: 2, accounts: [
    { legacy_id: "legacy-1", email: "one@example.test" },
    { legacy_id: "legacy-2", email: "two@example.test" },
  ] });
});

test("rejects no accounts or incomplete IDs and emails", () => {
  for (const value of [null, [], [{ id: "", email: "one@example.test" }], [{ id: "1" }], [{ id: "1", email: "invalid" }]]) {
    assert.throws(() => buildLegacyIdentityExport(value));
  }
});

test("rejects duplicate IDs and ambiguous case-insensitive email matches", () => {
  assert.throws(() => buildLegacyIdentityExport([
    { id: "1", email: "one@example.test" }, { id: "1", email: "two@example.test" },
  ]));
  assert.throws(() => buildLegacyIdentityExport([
    { id: "1", email: "one@example.test" }, { id: "2", email: " ONE@example.test " },
  ]));
});
