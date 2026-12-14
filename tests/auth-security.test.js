import test from "node:test";
import assert from "node:assert/strict";
import { createShareToken } from "../src/lib/shareToken.js";
import { sanitizeReturnTo } from "../src/lib/authReturnTo.js";
test("sharing tokens are 144-bit hex and different",()=>{const tokens=Array.from({length:64},()=>createShareToken());assert.ok(tokens.every(t=>/^[a-f0-9]{36}$/.test(t)));assert.equal(new Set(tokens).size,64);});
test("auth redirects stay on the app and remove bootstrap credentials",()=>{const old=globalThis.window;globalThis.window={location:{origin:"https://vdcrafts.com"}};try{assert.equal(sanitizeReturnTo("/dashboard"),"/dashboard");assert.equal(sanitizeReturnTo("https://external.invalid/"),"/");assert.equal(sanitizeReturnTo("/reset-password?token=sample"),"/");assert.equal(sanitizeReturnTo("/dashboard?access_token=sample&x=1"),"/dashboard?x=1");assert.equal(sanitizeReturnTo("/.//external.invalid"),"/");}finally{if(old===undefined)delete globalThis.window;else globalThis.window=old;}});
