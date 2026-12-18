import test from "node:test";
import assert from "node:assert/strict";
import { PREMIUM_POLICY } from "../src/lib/billing/expert-preview.js";
import { DEFAULT_PLANS, PLAN_IDS, formatPrice } from "../src/lib/billing/plans.js";
import { primaryPeriodPrice, approvedPeriodPrice } from "../src/lib/billing/pricing-preview.js";
import { priceFrame, PRICE_MOTION_DURATION_MS } from "../src/lib/ui-price-motion.js";

test("Premium is a planned offer, not an actual entitlement; credits and quotas are pending",()=>{
 assert.equal(PREMIUM_POLICY.name,"Premium");
 assert.equal(PREMIUM_POLICY.quotas,null);
 assert.deepEqual(PLAN_IDS,["guest","free","plus"]);
 assert.equal(DEFAULT_PLANS.premium,undefined);
 assert.equal(PREMIUM_POLICY.creditPolicy.rolloverCapsByPlan,null);
 assert.ok(PREMIUM_POLICY.creditPolicy.separateAIAndVideo&&PREMIUM_POLICY.creditPolicy.separatePurchasedBalance);
 assert.equal(PREMIUM_POLICY.creditPolicy.automaticPurchase,false);
 assert.ok(PREMIUM_POLICY.downgrade.preserveProjects&&PREMIUM_POLICY.downgrade.allowFreeEditing);
});

test("six month totals hide insignificant zero decimals in French and English",()=>{
 assert.equal(formatPrice(1600,"EUR","fr"),"16\u00a0€");
 assert.equal(formatPrice(3900,"EUR","fr"),"39\u00a0€");
 assert.equal(formatPrice(3900,"EUR","en"),"€39");
 assert.equal(formatPrice(299,"EUR","fr"),"2,99\u00a0€");
});

test("monthly and annual headlines animate for 1 second; six-month totals stay independent",()=>{
 assert.equal(PRICE_MOTION_DURATION_MS,1000);
 for(const [tier,start,end,total] of [["pro",299,249,1600],["premium",699,599,3900]]){
  const monthly=primaryPeriodPrice(tier,"monthly").monthlyEquivalentCents;
  const annual=primaryPeriodPrice(tier,"annual").monthlyEquivalentCents;
  assert.equal(monthly,start);assert.equal(annual,end);
  for(const [from,to] of [[monthly,annual],[annual,monthly]]){
   assert.equal(priceFrame(from,to,0),from);
   assert.notEqual(priceFrame(from,to,999),to);
   assert.equal(priceFrame(from,to,1000),to);
  }
  assert.equal(primaryPeriodPrice(tier,"semiannual"),null);
  assert.equal(approvedPeriodPrice(tier,"semiannual").totalCents,total);
 }
});
