import test from "node:test";
import assert from "node:assert/strict";
import { createHash } from "node:crypto";
import { allowedTemporaryImageExport, temporaryImageLink } from "../src/lib/temporary-image-export.server.js";

const NOW = Date.parse("2030-01-01T10:00:00Z");
const ADMIN = { id: "a".repeat(24), role: "admin" };
const OTHER = { id: "b".repeat(24), role: "admin" };
const URI = "mp/private/" + "c".repeat(24) + "/app-users/" + "d".repeat(24) + "/synthetic.jpg";
const hash = v => createHash("sha256").update(v).digest("hex");
const expected = { admin: hash(ADMIN.id), file: hash(URI) };
const config = (values = {}) => JSON.stringify({ fileUri: URI, expiresAt: new Date(NOW + 3600000).toISOString(), ...values });
const check = (user, raw) => allowedTemporaryImageExport(user, raw, NOW, expected);
const fakeUrl = "https://example.invalid/synthetic.jpg?token=fictional";
const signOk = async () => ({ signed_url: fakeUrl });

test("valid exact administrator and selected file pass", async () => {
  const result = await check(ADMIN, config());
  assert.equal(result.fileUri, URI);
});

test("anonymous, ordinary user and different admin are rejected", async () => {
  for (const user of [null, {}, { ...ADMIN, role: "user" }, OTHER]) assert.equal(await check(user, config()), null);
});

test("default deployment fingerprints reject synthetic files and users", async () => {
  assert.equal(await allowedTemporaryImageExport(ADMIN, config(), NOW), null);
});

test("missing secret or invalid JSON disables export", async () => {
  for (const raw of [null, undefined, "", "{", "null", "[]", "true", "{}"]) assert.equal(await check(ADMIN, raw), null);
});

test("exact URI fingerprint prevents signing another file or a public URI", async () => {
  for (const fileUri of [URI.replace("synthetic", "other"), "https://example.invalid/a.jpg", URI + "?other=1", URI.replace("synthetic.jpg", "../other.jpg")]) {
    assert.equal(await check(ADMIN, config({ fileUri })), null);
  }
});

test("unrecognized config fields are rejected", async () => {
  assert.equal(await check(ADMIN, config({ admin: OTHER.id })), null);
});

test("deadline must be UTC, within two hours and allow a 60-second link", async () => {
  for (const expiresAt of ["not-a-date", "2030-01-01T11:00:00", new Date(NOW).toISOString(), new Date(NOW + 59999).toISOString(), new Date(NOW + 7200001).toISOString()]) {
    assert.equal(await check(ADMIN, config({ expiresAt })), null);
  }
});

test("signer is never called for denied identities, missing secret or wrong files", async () => {
  let calls = 0;
  const sign = async () => { calls++; return signOk(); };
  for (const [user, raw] of [[null, config()], [OTHER, config()], [ADMIN, undefined], [ADMIN, config({ fileUri: URI.replace("synthetic", "other") })]]) {
    await assert.rejects(temporaryImageLink(user, raw, sign, () => NOW, expected), e => e.status === 403);
  }
  assert.equal(calls, 0);
});

test("signer receives exactly this URI with a 60-second duration; no extra fields returned", async () => {
  const response = await temporaryImageLink(ADMIN, config(), async args => {
    assert.deepEqual(args, { file_uri: URI, expires_in: 60 });
    return { signed_url: fakeUrl, internal: "secret" };
  }, () => NOW, expected);
  assert.deepEqual(response, { signedUrl: fakeUrl });
});

test("unsafe or malformed provider responses fail closed", async () => {
  for (const signed_url of [null, "http://example.invalid/a?x=1", "javascript:alert(1)", "https://user:pass@example.invalid/a?x=1", "https://example.invalid/a", "https://example.invalid:8443/a?x=1", "https://example.invalid/a?x=1#fragment"]) {
    await assert.rejects(temporaryImageLink(ADMIN, config(), async () => ({ signed_url }), () => NOW, expected), e => e.status === 503);
  }
});

test("provider exception is sanitized", async () => {
  await assert.rejects(temporaryImageLink(ADMIN, config(), async () => { throw new Error(URI + fakeUrl); }, () => NOW, expected), e => e.status === 503 && !e.message.includes(URI) && !e.message.includes(fakeUrl));
});

test("a response after expiration is not returned", async () => {
  let i = 0;
  await assert.rejects(temporaryImageLink(ADMIN, config(), signOk, () => i++ === 0 ? NOW : NOW + 7200000, expected), e => e.status === 503);
});
