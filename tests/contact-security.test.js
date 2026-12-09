import test from "node:test";
import assert from "node:assert/strict";
import { acceptsContactChallenge, contactQuotaExceeded } from "../src/lib/contact-security.js";

const hosts = ["vdcrafts.com"];
const good = {success:true,action:"contact",hostname:"vdcrafts.com"};
test("valid contact challenge", () => assert.equal(acceptsContactChallenge(good,hosts),true));
test("failed, expired, wrong action and host are rejected", () => {
  for (const result of [null,{...good,success:false},{...good,action:"login"},{...good,hostname:"other.example"}]) assert.equal(acceptsContactChallenge(result,hosts),false);
});
test("quota limits and unavailable count", () => {
  assert.equal(contactQuotaExceeded(4,29,99),false);
  for (const counts of [[5,0,0],[0,30,0],[0,0,100],[undefined,0,0]]) assert.equal(contactQuotaExceeded(...counts),true);
});
