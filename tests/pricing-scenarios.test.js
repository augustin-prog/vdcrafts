import test from "node:test";
import assert from "node:assert/strict";
import { PRICING_SCENARIOS, DRAFT_PERIODS, draftPrice, DRAFT_INNOVATIONS } from "../src/lib/billing/pricing-scenarios.js";
import { priceFrame, PRICE_MOTION_DURATION_MS } from "../src/lib/ui-price-motion.js";

test("draft scenarios cover three periods for both paid offers; exact and monotonic", () => {
  for (const s of PRICING_SCENARIOS) {
    for (const tier of ["pro", "expert"]) {
      let preceding = Infinity;
      for (const period of Object.keys(DRAFT_PERIODS)) {
        const p = draftPrice(s.id, tier, period);
        assert.equal(p.months, DRAFT_PERIODS[period]);
        assert.equal(p.totalCents, p.monthlyEquivalentCents * p.months);
        assert.ok(Number.isSafeInteger(p.totalCents));
        assert.ok(p.monthlyEquivalentCents < preceding);
        assert.equal(p.savingsCents, (s[tier][0] - p.monthlyEquivalentCents) * p.months);
        preceding = p.monthlyEquivalentCents;
      }
    }
    for (const period of Object.keys(DRAFT_PERIODS)) assert.ok(draftPrice(s.id,"expert",period).monthlyEquivalentCents > draftPrice(s.id,"pro",period).monthlyEquivalentCents);
  }
  assert.equal(draftPrice("balanced","pro","semiannual").totalCents,1674);
  assert.equal(draftPrice("balanced","expert","annual").totalCents,7188);
  assert.equal(draftPrice("missing","pro","monthly"),null);
  assert.equal(draftPrice("balanced","free","monthly"),null);
  assert.equal(draftPrice("balanced","pro","__proto__"),null);
});

test("period and scenario changes animate to the exact price in 1.25s", () => {
  for (const tier of ["pro","expert"]) {
    const values=PRICING_SCENARIOS.flatMap(s=>Object.keys(DRAFT_PERIODS).map(p=>draftPrice(s.id,tier,p).monthlyEquivalentCents));
    for (const a of values) for (const b of values) {
      if (a===b) continue;
      assert.equal(priceFrame(a,b,0),a);
      assert.notEqual(priceFrame(a,b,PRICE_MOTION_DURATION_MS-1),b);
      assert.equal(priceFrame(a,b,PRICE_MOTION_DURATION_MS),b);
    }
  }
});
test("allocation includes each of the 13 remaining innovations with three bilingual scopes", () => {
  assert.equal(DRAFT_INNOVATIONS.length,13);
  assert.equal(new Set(DRAFT_INNOVATIONS.map(i=>i.id)).size,13);
  assert.ok(!DRAFT_INNOVATIONS.some(i=>i.id==="connect"));
  for (const i of DRAFT_INNOVATIONS) {
    assert.equal(i.levels.length,3);
    for (const l of i.levels) assert.ok(l.length===2&&l.every(t=>typeof t==="string"&&t.length>0));
  }
});
