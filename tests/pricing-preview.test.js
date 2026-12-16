import test from "node:test";
import assert from "node:assert/strict";
import {annualPreview,planLimit,recommendPlan} from "../src/lib/billing/pricing-preview.js";
test("approved yearly preview uses exact cents and rejects changed price or currency",()=>{assert.deepEqual(annualPreview(299,"EUR"),{annualCents:2988,monthlyEquivalentCents:249,savingsCents:600,discountPercent:17});assert.equal(annualPreview(399,"EUR"),null);assert.equal(annualPreview(299,"USD"),null);});

test("needs simulator uses configured quotas and never invents an extra price",()=>{const plans={free:{quotas:{projects:10,ai_generations_per_month:5}},plus:{quotas:{projects:-1,ai_generations_per_month:50},technical:{projects:500}}};assert.equal(planLimit(plans.plus,"projects"),500);assert.equal(recommendPlan(plans,{projects:10,ai:5,premium:false}),"free");assert.equal(recommendPlan(plans,{projects:11,ai:5,premium:false}),"plus");assert.equal(recommendPlan(plans,{projects:1,ai:0,premium:true}),"plus");assert.equal(recommendPlan(plans,{projects:501,ai:5,premium:false}),null);});
