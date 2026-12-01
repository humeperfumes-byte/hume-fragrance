import test from "node:test";
import assert from "node:assert/strict";
import { loadRazorpayCheckout } from "../lib/razorpay-checkout-client";

test("standard and Magic SDK loads serialize, keep their own constructors, and retry failures", async () => {
  const previousWindow = Object.getOwnPropertyDescriptor(globalThis, "window"), previousDocument = Object.getOwnPropertyDescriptor(globalThis, "document");
  type Script = { src: string; async: boolean; dataset: Record<string, string>; onload: (() => void) | null; onerror: (() => void) | null; remove: () => void };
  const loaded: string[] = [];
  const Standard = class {}, Magic = class {};
  let failNext = true;
  const win: { Razorpay?: unknown; setTimeout: () => number; clearTimeout: () => void } = { setTimeout: () => 1, clearTimeout() {} };
  Object.defineProperty(globalThis, "window", { configurable: true, value: win });
  Object.defineProperty(globalThis, "document", { configurable: true, value: {
    createElement: () => ({ src: "", async: false, dataset: {}, onload: null, onerror: null, remove() {} }),
    body: { appendChild(script: Script) {
      loaded.push(script.dataset.humePaymentSdk);
      queueMicrotask(() => {
        if (failNext) { failNext = false; script.onerror?.(); return; }
        win.Razorpay = script.dataset.humePaymentSdk === "magic" ? Magic : Standard;
        script.onload?.();
      });
    } },
  } });
  try {
    await assert.rejects(loadRazorpayCheckout("magic"), /could not load/);
    const [standard, magic] = await Promise.all([loadRazorpayCheckout("standard"), loadRazorpayCheckout("magic")]);
    assert.equal(standard, Standard); assert.equal(magic, Magic);
    assert.equal(await loadRazorpayCheckout("standard"), Standard);
    assert.equal(await loadRazorpayCheckout("magic"), Magic);
    assert.equal(win.Razorpay, Magic);
    assert.deepEqual(loaded, ["magic", "standard", "magic"]);
  } finally {
    if (previousWindow) Object.defineProperty(globalThis, "window", previousWindow); else Reflect.deleteProperty(globalThis, "window");
    if (previousDocument) Object.defineProperty(globalThis, "document", previousDocument); else Reflect.deleteProperty(globalThis, "document");
  }
});
