import test from "node:test";
import assert from "node:assert/strict";
import {annualPreview,planLimit,recommendPlan,approvedPeriodPrice,displayPeriodPrice,compatibilityByPlan,primaryPeriodPrice,PRIMARY_BILLING_PERIODS} from "../src/lib/billing/pricing-preview.js";
test("approved yearly preview uses exact cents and rejects changed price or currency",()=>{assert.deepEqual(annualPreview(299,"EUR"),{annualCents:2988,monthlyEquivalentCents:249,savingsCents:600,discountPercent:17});assert.equal(annualPreview(399,"EUR"),null);assert.equal(annualPreview(299,"USD"),null);});

test("needs simulator uses configured quotas and never invents an extra price",()=>{const plans={free:{quotas:{projects:10,ai_generations_per_month:5}},plus:{quotas:{projects:-1,ai_generations_per_month:50},technical:{projects:500}}};assert.equal(planLimit(plans.plus,"projects"),500);assert.equal(recommendPlan(plans,{projects:10,ai:5,premium:false}),"free");assert.equal(recommendPlan(plans,{projects:11,ai:5,premium:false}),"plus");assert.equal(recommendPlan(plans,{projects:1,ai:0,premium:true}),"plus");assert.equal(recommendPlan(plans,{projects:501,ai:5,premium:false}),null);});

test("approved Pro and Premium totals stay exact, including rounded 16 EUR equivalent",()=>{
 const pro=approvedPeriodPrice("pro","semiannual");
 assert.deepEqual(pro,{months:6,totalCents:1600,monthlyEquivalentCents:267,approximate:true,savingsCents:194,discountPercent:11});
 assert.equal(approvedPeriodPrice("pro","annual").totalCents,2988);
 assert.equal(approvedPeriodPrice("premium","monthly").totalCents,699);
 assert.equal(approvedPeriodPrice("premium","semiannual").totalCents,3900);
 assert.equal(approvedPeriodPrice("premium","annual").totalCents,7188);
 assert.equal(approvedPeriodPrice("pro","semiannual",399,"EUR"),null);
 assert.equal(approvedPeriodPrice("pro","annual",299,"USD"),null);
 assert.equal(approvedPeriodPrice("pro","monthly",399,"USD").totalCents,399);
 assert.equal(approvedPeriodPrice("__proto__","monthly"),null);
 assert.equal(approvedPeriodPrice("pro","__proto__"),null);
});
test("neutral compatibility evaluates both known tiers and never invents Premium limits",()=>{
 const plans={free:{quotas:{projects:10,ai_generations_per_month:2}},plus:{quotas:{projects:-1,ai_generations_per_month:50},technical:{projects:500}}};
 const assess=(needs)=>compatibilityByPlan(plans,{projects:1,ai:0,...needs});
 assert.deepEqual(assess({}),{free:"yes",plus:"yes",premium:"pending"});
 assert.deepEqual(assess({hd:true}),{free:"no",plus:"yes",premium:"pending"});
 assert.deepEqual(assess({automation:true}),{free:"no",plus:"no",premium:"pending"});
 assert.deepEqual(assess({video:"720"}),{free:"pending",plus:"pending",premium:"pending"});
 assert.deepEqual(assess({video:"1080"}),{free:"no",plus:"pending",premium:"pending"});
 assert.deepEqual(assess({video:"4k"}),{free:"no",plus:"no",premium:"pending"});
 assert.deepEqual(assess({projects:501}),{free:"no",plus:"no",premium:"pending"});
});

test("six-month headline uses the exact total and the six-month unit",()=>{
 for(const [tier,cents] of [["pro",1600],["premium",3900]]){
  assert.deepEqual(displayPeriodPrice(approvedPeriodPrice(tier,"semiannual")),{cents,unit:"sixMonths",compactWhole:true});
 }
 assert.deepEqual(displayPeriodPrice(approvedPeriodPrice("pro","annual")),{cents:249,unit:"month",compactWhole:false});
 assert.equal(displayPeriodPrice(null),null);
});

test("main selector compares monthly and annual rates only; six-month totals remain separate",()=>{
 assert.deepEqual(PRIMARY_BILLING_PERIODS,["monthly","annual"]);
 for(const [tier,monthly,annual,six] of [["pro",299,249,1600],["premium",699,599,3900]]){
  assert.equal(primaryPeriodPrice(tier,"monthly").monthlyEquivalentCents,monthly);
  assert.equal(primaryPeriodPrice(tier,"annual").monthlyEquivalentCents,annual);
  assert.equal(primaryPeriodPrice(tier,"semiannual"),null);
  assert.equal(approvedPeriodPrice(tier,"semiannual").totalCents,six);
 }
 assert.equal(primaryPeriodPrice("pro","annual",399,"EUR"),null);
});
