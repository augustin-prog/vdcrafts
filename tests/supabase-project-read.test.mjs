import test from "node:test";
import assert from "node:assert/strict";
import { createSupabaseProjectReader } from "../src/lib/supabase-project-read.server.js";

const A = "11111111-1111-4111-8111-111111111111";
const B = "22222222-2222-4222-8222-222222222222";
const config = { url: "https://example.supabase.co", publishableKey: "sb_publishable_" + "p".repeat(24), secretKey: "sb_secret_" + "s".repeat(24) };
const bearer = "Bearer aaa.bbb.ccc";
const json = (body, status = 200) => Response.json(body, { status });
const identity = (id = A) => ({ id, email: "fiction@example.com", email_confirmed_at: "2026-01-01T00:00:00Z", user_metadata: { role: "admin" }, app_metadata: { role: "admin" } });
const profile = (id = A, role = "user") => ({ id, role, full_name: null });
const project = (id, owner_id = A) => ({ id, owner_id, created_by_id: A });
function mock(...results) {
  const calls = [];
  const fetch = async (url, opts) => {
    calls.push({ url: new URL(url), opts });
    if (!results.length) throw new Error("Unexpected request");
    const result = results.shift();
    if (result instanceof Error) throw result;
    return result;
  };
  return { fetch, calls };
}
const rejects = (promise, status) => assert.rejects(promise, error => error.status === status);
async function reader(...responses) {
  const m = mock(json(identity()), json([profile()]), ...responses);
  return { service: await createSupabaseProjectReader(bearer, config, m.fetch), ...m };
}

test("unverified caller cannot access the privileged database", async () => {
  const m = mock(json({}, 401));
  await rejects(createSupabaseProjectReader(bearer, config, m.fetch), 401);
  assert.equal(m.calls.length, 1);
  assert.equal(m.calls[0].opts.headers.apikey, config.publishableKey);
  const absent = mock();
  await rejects(createSupabaseProjectReader(null, config, absent.fetch), 401);
  assert.equal(absent.calls.length, 0);
});

test("profile is authoritative, credentials are split and redirects forbidden", async () => {
  const { service, calls } = await reader();
  assert.equal(service.user.role, "user");
  assert.equal(service.user.id, A);
  assert.equal(calls[0].opts.headers.Authorization, bearer);
  assert.equal(calls[1].url.pathname, "/rest/v1/profiles");
  assert.equal(calls[1].url.searchParams.get("id"), "eq." + A);
  assert.equal(calls[1].opts.headers.apikey, config.secretKey);
  assert.equal(calls[1].opts.headers.Authorization, undefined);
  assert.ok(calls.every(c => c.opts.redirect === "error" && c.opts.cache === "no-store"));
  assert.equal(JSON.stringify(service).includes(config.secretKey), false);
  assert.ok(Object.isFrozen(service.user));
});

test("missing and mismatched profiles and unknown roles fail closed", async () => {
  for (const [rows, status] of [[[], 403], [[profile(B)], 503], [[profile(A, "owner")], 503], [[profile(), profile()], 503]]) {
    const m = mock(json(identity()), json(rows));
    await rejects(createSupabaseProjectReader(bearer, config, m.fetch), status);
    assert.equal(m.calls.length, 2);
  }
});

test("invalid server key never reaches the data endpoint", async () => {
  for (const secretKey of [undefined, config.publishableKey, "test"]) {
    const m = mock(json(identity()));
    await rejects(createSupabaseProjectReader(bearer, { ...config, secretKey }, m.fetch), 503);
    assert.equal(m.calls.length, 1);
  }
});

test("detail read scopes both identity and ID, including old IDs", async () => {
  const id = "abcdef012345abcdef012345";
  const { service, calls } = await reader(json([project(id)]));
  assert.equal((await service.getOwnedProject(id)).id, id);
  const query = calls[2].url.searchParams;
  assert.equal(query.get("owner_id"), "eq." + A);
  assert.equal(query.get("id"), "eq." + id);
  assert.equal(query.get("limit"), "2");
  assert.match(query.get("select"), /,content,/);
});

test("foreign or missing detail cannot be distinguished and ownership is double-checked", async () => {
  const { service } = await reader(json([]), json([project("x", B)]), json([project("y")]));
  await rejects(service.getOwnedProject("x"), 403);
  await rejects(service.getOwnedProject("x"), 503);
  await rejects(service.getOwnedProject("x"), 503);
});

test("admin profile does not bypass owner-only project read", async () => {
  const m = mock(json(identity(B)), json([profile(B, "admin")]), json([]));
  const service = await createSupabaseProjectReader(bearer, config, m.fetch);
  assert.equal(service.user.role, "admin");
  await rejects(service.getOwnedProject("x"), 403);
  assert.equal(m.calls[2].url.searchParams.get("owner_id"), "eq." + B);
});

test("pagination is stable, bounded, and returns metadata without content or share tokens", async () => {
  const { service, calls } = await reader(json([{ ...project("x"), content: {}, share_token: "private-token" }, project("y")]));
  const result = await service.listOwnedProjects({ skip: 1, limit: 2 });
  assert.equal(result.length, 2);
  assert.equal(result[0].content, undefined);
  assert.equal(result[0].share_token, undefined);
  assert.equal(result[0].created_by_id, undefined);
  const query = calls[2].url.searchParams;
  assert.equal(query.get("owner_id"), "eq." + A);
  assert.equal(query.get("order"), "updated_date.desc,id.asc");
  assert.equal(query.get("offset"), "1");
  assert.equal(query.get("limit"), "2");
  assert.ok(!query.get("select").split(",").includes("content"));
  assert.ok(!query.get("select").split(",").includes("share_token"));
});

test("malformed IDs, filters, and pagination never reach the database", async () => {
  const { service, calls } = await reader();
  for (const id of ["", "x,or(id.eq.y)", "x\n", 42, "a".repeat(81)]) await rejects(service.getOwnedProject(id), 400);
  for (const args of [null, [], { limit: 0 }, { limit: 101 }, { limit: "1" }, { skip: -1 }, { skip: 100001 }]) await rejects(service.listOwnedProjects(args), 400);
  assert.equal(calls.length, 2);
});

test("list refuses mixed ownership, duplicate rows and oversized result", async () => {
  const { service } = await reader(json([project("x", B)]), json([project("x"), project("x")]), json([project("x"), project("y")]));
  await rejects(service.listOwnedProjects(), 503);
  await rejects(service.listOwnedProjects(), 503);
  await rejects(service.listOwnedProjects({ limit: 1 }), 503);
});

test("database failure is sanitized, no fallback to another credential", async () => {
  const { service, calls } = await reader(json({ message: config.secretKey }, 403), new Error(config.secretKey));
  for (let i = 0; i < 2; i++) await assert.rejects(service.getOwnedProject("x"), error => error.status === 503 && !error.message.includes(config.secretKey));
  assert.equal(calls.length, 4);
  assert.equal(calls[2].opts.headers.apikey, config.secretKey);
});
