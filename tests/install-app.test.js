import { test } from "node:test";
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { runInNewContext } from "node:vm";
import { device, installScript, read, record, snooze } from "../src/lib/install-app.js";

test("the browser can find the manifest and square PNGs for Chrome and Apple", () => {
  const head = readFileSync("src/routes/__root.jsx", "utf8");
  assert.match(head, /rel: "manifest", href: "\/app.webmanifest"/);
  assert.match(head, /apple-touch-icon.*app-icon-180.png/);
  const manifest = JSON.parse(readFileSync("public/app.webmanifest", "utf8"));
  assert.equal(manifest.display, "standalone");
  assert.equal(manifest.start_url, "/");
  for (const size of [48, 180, 192, 512]) {
    const path = "/app-icon-" + size + ".png";
    const bytes = readFileSync("public" + path);
    assert.equal(bytes.toString("ascii", 1, 4), "PNG");
    assert.deepEqual([bytes.readUInt32BE(16), bytes.readUInt32BE(20)], [size, size]);
    if (size >= 192) assert.ok(manifest.icons.some(icon => icon.src === path && icon.sizes === size + "x" + size));
  }
});

test("capture the native event before hydration and clear it after installation", () => {
  const window = new EventTarget();
  runInNewContext(installScript, { window });
  const prompt = new Event("beforeinstallprompt", { cancelable: true });
  window.dispatchEvent(prompt);
  assert.equal(window.pwaPrompt, prompt);
  window.dispatchEvent(new Event("appinstalled"));
  assert.equal(window.pwaPrompt, null);
  assert.equal(window.pwaAdded, true);
});

test("select instructions by platform, including an iPad in desktop mode", () => {
  assert.equal(device({userAgent:"iPhone CriOS"}), "ios");
  assert.equal(device({userAgent:"Macintosh Safari", platform:"MacIntel", maxTouchPoints:5}), "ios");
  assert.equal(device({userAgent:"Android Chrome Safari"}), "android");
  assert.equal(device({userAgent:"Macintosh Safari"}), "safari");
  assert.equal(device({userAgent:"Chrome Safari"}), "desktop");
});

test("dismissal pauses invitations for 30 days without changing activity", () => {
  const values = new Map();
  const storage = Object.getOwnPropertyDescriptor(globalThis, "localStorage");
  const previous = globalThis.window;
  try {
    globalThis.window = new EventTarget();
    Object.defineProperty(globalThis, "localStorage", { configurable:true, value:{
      getItem:key=>values.get(key), setItem:(key,value)=>values.set(key,value)
    }});
    record("activity", 2);
    const start = Date.now();
    snooze();
    assert.equal(read("activity"), 2);
    assert.ok(read("later") >= start + 30 * 86400000);
    assert.ok(read("later") <= Date.now() + 30 * 86400000);
  } finally {
    if (previous === undefined) delete globalThis.window;
    else globalThis.window = previous;
    if (storage === undefined) delete globalThis.localStorage;
    else Object.defineProperty(globalThis,"localStorage",storage);
  }
});
