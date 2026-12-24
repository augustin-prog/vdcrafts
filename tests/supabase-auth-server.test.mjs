import { test } from "node:test";
import assert from "node:assert/strict";
import { parseSupabaseBearer, assertSupabaseAuthConfig, verifySupabaseUser } from "../src/lib/supabase-auth.server.js";

// Synthetic fixtures only; strings are assembled to avoid secret scanner false positives.
const config = { url: "https://synthetic.supabase.co", publishableKey: "sb_publishable_" + "x".repeat(24) };
const bearer = "Bearer fake.header.signature";
const identity = { id: "12345678-1234-1234-1234-123456789012", email: "example@example.test",
  email_confirmed_at: "2026-01-01T00:00:00Z", is_anonymous: false,
  role: "admin", user_metadata: { role: "admin" }, app_metadata: { role: "admin" } };
const json = (body, status = 200) => Response.json(body, { status });

test("strict bearer parsing rejects malformed tokens and credentials", () => {
  assert.equal(parseSupabaseBearer(bearer), "fake.header.signature");
  for (const a of [null, "", "Basic abcd", "Bearer abc", "Bearer a.b.c, Bearer x.y.z", "Bearer a.b.c\n", "Bearer " + "x".repeat(17000)]) {
    // The final-newline case must not be accepted by JS's end-anchor semantics.
    assert.equal(parseSupabaseBearer(a), null);
  }
});
test("missing and invalid credentials do not contact Auth", async () => {
  assert.equal(await verifySupabaseUser(null, undefined, () => assert.fail()), null);
  assert.equal(await verifySupabaseUser("Bearer invalid", config, () => assert.fail()), null);
});
test("runtime config rejects wrong origin, paths and non-publishable keys", () => {
  for (const bad of [{...config,url:"https://synthetic.supabase.co.evil.example"}, {...config,url:"https://synthetic.supabase.co/auth"}, {...config,url:"http://synthetic.supabase.co"}, {...config,publishableKey:"secret"}, {...config,url:config.url+"\n"}, {...config,publishableKey:config.publishableKey+"\n"}, null, {}]) {
    assert.throws(() => assertSupabaseAuthConfig(bad), { status: 503, code: "AUTH_UNAVAILABLE" });
  }
});
test("verified identity returns only trusted identity fields, never app privilege metadata", async () => {
  const result = await verifySupabaseUser(bearer, config, async (url, opts) => {
    assert.equal(url, config.url + "/auth/v1/user");
    assert.equal(opts.headers.apikey, config.publishableKey);
    assert.equal(opts.headers.Authorization, bearer);
    assert.equal(opts.redirect, "error");
    assert.equal(opts.cache, "no-store");
    return json(identity);
  });
  assert.deepEqual(result, { id: identity.id, email: identity.email });
  assert.equal(Object.isFrozen(result), true);
});
test("Auth refusal returns unauthenticated", async () => {
  for (const code of [401,403]) assert.equal(await verifySupabaseUser(bearer, config, async () => json({},code)), null);
});
test("unconfirmed and anonymous identities are rejected", async () => {
  for (const user of [{...identity,email_confirmed_at:null},{...identity,email_confirmed_at:"bad"},{...identity,is_anonymous:true,email:null}]) {
    assert.equal(await verifySupabaseUser(bearer,config,async () => json(user)),null);
  }
});
test("malformed success response fails closed", async () => {
  for (const user of [null, {}, {...identity,id:"not-a-uuid"}, {...identity,email:null}]) {
    await assert.rejects(verifySupabaseUser(bearer,config,async () => json(user)), { status:503 });
  }
  await assert.rejects(verifySupabaseUser(bearer,config,async () => new Response("not JSON")), {status:503});
});
test("network, redirect and service failures are not sign-outs", async () => {
  await assert.rejects(verifySupabaseUser(bearer,config,async () => { throw Error("fetch failed"); }), {status:503});
  for (const status of [301,429,500,502,503]) {
    await assert.rejects(verifySupabaseUser(bearer,config,async () => json({},status)), {status: status===429?429:503});
  }
});
