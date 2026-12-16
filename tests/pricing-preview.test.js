import test from "node:test";
import assert from "node:assert/strict";
import {annualPreview} from "../src/lib/billing/pricing-preview.js";
test("approved yearly preview uses exact cents and rejects changed price or currency",()=>{assert.deepEqual(annualPreview(299,"EUR"),{annualCents:2988,monthlyEquivalentCents:249,savingsCents:600,discountPercent:17});assert.equal(annualPreview(399,"EUR"),null);assert.equal(annualPreview(299,"USD"),null);});
