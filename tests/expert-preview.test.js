import test from "node:test";
import assert from "node:assert/strict";
import { PREMIUM_POLICY } from "../src/lib/billing/expert-preview.js";
import { DEFAULT_PLANS, PLAN_IDS } from "../src/lib/billing/plans.js";
import { approvedPeriodPrice,displayPeriodPrice } from "../src/lib/billing/pricing-preview.js";
import { priceFrame, formatAnimatedMoney, PRICE_MOTION_DURATION_MS } from "../src/lib/ui-price-motion.js";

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
test("every approved period animates both directions to the displayed cents",()=>{
 for(const tier of ["pro","premium"]){
  const values=["monthly","semiannual","annual"].map(p=>displayPeriodPrice(approvedPeriodPrice(tier,p)).cents);
  for(const a of values)for(const b of values){
   if(a===b)continue;
   assert.equal(priceFrame(a,b,0),a);
   assert.notEqual(priceFrame(a,b,PRICE_MOTION_DURATION_MS-1),b);
   assert.equal(priceFrame(a,b,PRICE_MOTION_DURATION_MS),b);
  }
 }
});

test("six month totals hide insignificant zero decimals in French and English",()=>{
 assert.equal(formatAnimatedMoney(1600,"EUR","fr",true),"16\u00a0€");
 assert.equal(formatAnimatedMoney(3900,"EUR","fr",true),"39\u00a0€");
 assert.equal(formatAnimatedMoney(3900,"EUR","en",true),"€39");
 assert.equal(formatAnimatedMoney(299,"EUR","fr"),"2,99\u00a0€");
});
