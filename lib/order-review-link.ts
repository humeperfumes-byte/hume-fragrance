import { createHmac, timingSafeEqual } from "node:crypto";

function secret() {
  const value = process.env.ORDER_REVIEW_SECRET || process.env.ADMIN_TOKEN;
  if (!value) throw new Error("ORDER_REVIEW_SECRET or ADMIN_TOKEN must be configured");
  return value;
}

export function createOrderReviewToken(orderId: string) {
  const payload = Buffer.from(JSON.stringify({ orderId, expiresAt: Date.now() + 180 * 24 * 60 * 60 * 1000 })).toString("base64url");
  const signature = createHmac("sha256", secret()).update(payload).digest("base64url");
  return `${payload}.${signature}`;
}

export function readOrderReviewToken(token: string) {
  const [payload, signature] = token.split(".");
  if (!payload || !signature) return null;
  const expected = createHmac("sha256", secret()).update(payload).digest();
  let actual: Buffer;
  try { actual = Buffer.from(signature, "base64url"); } catch { return null; }
  if (actual.length !== expected.length || !timingSafeEqual(actual, expected)) return null;
  try {
    const data = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as { orderId?: unknown; expiresAt?: unknown };
    return typeof data.orderId === "string" && typeof data.expiresAt === "number" && data.expiresAt > Date.now() ? data.orderId : null;
  } catch { return null; }
}
