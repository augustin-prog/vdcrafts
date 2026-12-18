import test from "node:test";
import assert from "node:assert/strict";
import { expertPricePreview, EXPERT_DRAFT_QUOTAS } from "../src/lib/billing/expert-preview.js";
import { DEFAULT_PLANS, PLAN_IDS, effectiveLimit } from "../src/lib/billing/plans.js";
import { priceFrame, PRICE_MOTION_DURATION_MS } from "../src/lib/ui-price-motion.js";

test("Expert preview preserves approved prices, exact totals and savings", () => {
  assert.deepEqual(expertPricePreview("monthly"), { months: 1, totalCents: 799, monthlyEquivalentCents: 799, savingsCents: 0, discountPercent: 0 });
  assert.deepEqual(expertPricePreview("semiannual"), { months: 6, totalCents: 4494, monthlyEquivalentCents: 749, savingsCents: 300, discountPercent: 6 });
  assert.deepEqual(expertPricePreview("annual"), { months: 12, totalCents: 8388, monthlyEquivalentCents: 699, savingsCents: 1200, discountPercent: 13 });
  assert.equal(expertPricePreview("invalid"), null);
  assert.equal(expertPricePreview("__proto__"), null);
});

test("Expert targets remain drafts, without changing actual subscription IDs", () => {
  assert.deepEqual(PLAN_IDS, ["guest", "free", "plus"]);
  assert.equal(DEFAULT_PLANS.expert, undefined);
  for (const [key, draft] of Object.entries(EXPERT_DRAFT_QUOTAS)) assert.ok(draft > effectiveLimit(DEFAULT_PLANS.plus, key));
});

test("every pair of Expert periods animates both directions to the exact price", () => {
  const prices = ["monthly", "semiannual", "annual"].map(p => expertPricePreview(p).monthlyEquivalentCents);
  for (const from of prices) for (const to of prices) {
    if (from === to) continue;
    assert.equal(priceFrame(from, to, 0), from);
    assert.notEqual(priceFrame(from, to, PRICE_MOTION_DURATION_MS - 1), to);
    assert.equal(priceFrame(from, to, PRICE_MOTION_DURATION_MS), to);
  }
});
