import assert from "node:assert/strict";
import test from "node:test";
import { requestAdminSession } from "../lib/admin-session-request";

test("admin sign-in waits for a slow response and sends only its own authentication data", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (_input, init) => {
      assert.equal(init?.credentials, "same-origin");
      assert.equal(init?.cache, "no-store");
      assert.equal(new Headers(init?.headers).get("x-hume-account-token"), null);
      assert.deepEqual(JSON.parse(String(init?.body)), { token: "test-only" });
      await new Promise(resolve => setTimeout(resolve, 30));
      return Response.json({ success: true });
    };
    await requestAdminSession("test-only", 1000);
  } finally { globalThis.fetch = original; }
});

test("admin sign-in reports invalid tokens without accepting the session", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async () => Response.json({ success: false, error: "Invalid API Token" }, { status: 401 });
    await assert.rejects(requestAdminSession("test-only"), /Invalid API Token/);
  } finally { globalThis.fetch = original; }
});

test("admin sign-in times out a stalled response body, too", async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (_input, init) => new Response(new ReadableStream({
      start(controller) {
        init?.signal?.addEventListener("abort", () => controller.error(new DOMException("Aborted", "AbortError")), { once: true });
      },
    }), { headers: { "content-type": "application/json" } });
    await assert.rejects(requestAdminSession("test-only", 20), /sign-in server did not respond/);
  } finally { globalThis.fetch = original; }
});
