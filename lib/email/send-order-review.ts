import { SITE_URL } from "@/lib/site";
import { createOrderReviewToken } from "@/lib/order-review-link";
import { sendHumeEmail } from "./hume-mail-service";

export type OrderReviewEmailStatus = "sent" | "already_sent" | "pending" | "failed" | "dry_run" | "no_email";

export async function sendOrderReviewEmail(order: {
  id: string;
  orderNumber: string;
  fullName: string | null;
  email: string | null;
  cartSnapshot: Array<{ id: string; name: string; quantity: number; isGift?: boolean }>;
}): Promise<OrderReviewEmailStatus> {
  if (!order.email?.trim()) return "no_email";
  try {
    const token = createOrderReviewToken(order.id);
    const link = `${SITE_URL}/review-order?token=${encodeURIComponent(token)}`;
    const items = order.cartSnapshot.filter(item => !item.isGift).map(item => `• ${item.name} × ${item.quantity}`).join("\n");
    const name = order.fullName?.trim() || "there";
    const result = await sendHumeEmail({
      to: order.email,
      subject: `How did your HUME order feel? — ${order.orderNumber}`,
      messageType: "order_review",
      relatedType: "order-review",
      relatedId: order.id,
      idempotencyKey: `order-review:${order.id}:${order.email.toLowerCase()}`,
      payload: { orderNumber: order.orderNumber },
      text: `Hi ${name},\n\nYour HUME order has arrived. We’d love to hear how the whole experience felt and what you think of each fragrance.\n\nYour order\n${items}\n\nShare your review: ${link}\n\nThank you,\nHUME Fragrance`,
      html: `<!doctype html><html><body style="margin:0;background:#f5f1e9;color:#20251f;font-family:Arial,sans-serif"><div style="max-width:600px;margin:32px auto;background:#fff;border:1px solid #e8e1d5;padding:36px"><p style="letter-spacing:3px;font-size:11px;color:#92764e">HUME FRAGRANCE · YOUR ORDER</p><h1 style="font-family:Georgia,serif;font-weight:400">A little note about your scent?</h1><p>Hi ${escapeHtml(name)}, we hope your order has found its place in your day. Tell us about the purchase as a whole and each fragrance you tried.</p><p style="color:#766b5f;font-size:13px">ORDER #${escapeHtml(order.orderNumber)}</p><ul>${order.cartSnapshot.filter(item => !item.isGift).map(item => `<li>${escapeHtml(item.name)} × ${item.quantity}</li>`).join("")}</ul><p style="margin:30px 0"><a href="${escapeHtml(link)}" style="background:#213b32;color:white;padding:15px 22px;text-decoration:none;border-radius:5px">Share your experience</a></p><p style="font-size:12px;color:#766b5f">Your feedback helps us refine every HUME fragrance.</p></div></body></html>`,
    });
    if (result.status === "dry_run") return "dry_run";
    if (result.status === "pending") return "pending";
    if (result.status === "sent") return result.deduped ? "already_sent" : "sent";
    return "failed";
  } catch (error) {
    console.error("Failed to send order review email:", error);
    return "failed";
  }
}

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, char => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[char] || char);
}
