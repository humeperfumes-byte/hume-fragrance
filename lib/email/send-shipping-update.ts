import { SITE_URL } from "@/lib/site";
import { buildPublicTrackingUrl } from "@/lib/tracking-url";
import { sendHumeEmail } from "./hume-mail-service";

type ShippingUpdateEmailInput = {
  orderNumber: string;
  fullName: string;
  email: string | null;
  fulfillmentCarrier: string;
  trackingNumber: string;
};

export type ShippingUpdateEmailStatus =
  | "sent"
  | "already_sent"
  | "pending"
  | "failed"
  | "invalid_key"
  | "missing_key"
  | "dry_run"
  | "no_email";

function escapeHtml(value: string) {
  return value.replace(/[&<>"']/g, (character) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };
    return entities[character] || character;
  });
}

function formatCarrier(value: string) {
  const carriers: Record<string, string> = {
    shiprocket: "Shiprocket",
    delhivery: "Delhivery",
    shadowfax: "Shadowfax",
    bluedart: "Blue Dart",
  };
  return carriers[value.trim().toLowerCase()] || value.trim() || "Courier partner";
}

export async function sendShippingUpdateEmail(
  input: ShippingUpdateEmailInput,
): Promise<ShippingUpdateEmailStatus> {
  const recipient = input.email?.trim();
  if (!recipient) return "no_email";

  const name = input.fullName.trim() || "there";
  const carrier = formatCarrier(input.fulfillmentCarrier);
  const trackingNumber = input.trackingNumber.trim();
  const trackingUrl = buildPublicTrackingUrl(trackingNumber, SITE_URL);
  const safeName = escapeHtml(name);
  const safeCarrier = escapeHtml(carrier);
  const safeTrackingNumber = escapeHtml(trackingNumber);
  const safeOrderNumber = escapeHtml(input.orderNumber);
  const safeTrackingUrl = escapeHtml(trackingUrl);

  try {
    const result = await sendHumeEmail({
      to: recipient,
      subject: `Your HUME order is on its way — ${input.orderNumber}`,
      messageType: "shipping_update",
      relatedType: "order",
      relatedId: `${input.orderNumber}:${trackingNumber}`,
      idempotencyKey: `shipping-update:${input.orderNumber}:${trackingNumber}:${recipient.toLowerCase()}`,
      payload: { carrier, trackingNumber },
      text: [
        `Hi ${name},`,
        "",
        `Your HUME order ${input.orderNumber} has been booked for shipping.`,
        `Carrier: ${carrier}`,
        `Tracking ID: ${trackingNumber}`,
        `Track your order: ${trackingUrl}`,
        "",
        "Thank you for choosing HUME Fragrance.",
        "For help, contact support@humefragrance.com.",
      ].join("\n"),
      html: `<!doctype html>
<html>
  <body style="margin:0;background:#f6f2e9;color:#213b36;font-family:Arial,Helvetica,sans-serif;">
    <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="padding:32px 12px;background:#f6f2e9;">
      <tr><td align="center">
        <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="max-width:560px;background:#fff;border:1px solid #e8dfcf;border-radius:16px;overflow:hidden;">
          <tr><td style="padding:28px 28px 10px;text-align:center;color:#806743;font-size:12px;letter-spacing:3px;">HUME FRAGRANCE</td></tr>
          <tr><td style="padding:8px 28px 26px;text-align:center;">
            <h1 style="margin:0;color:#193d34;font-family:Georgia,serif;font-size:30px;font-weight:400;">Your order is on its way</h1>
            <p style="margin:14px 0 0;color:#58645f;font-size:15px;line-height:1.6;">Hi ${safeName}, your HUME order has been booked for shipping.</p>
          </td></tr>
          <tr><td style="padding:0 28px 24px;">
            <table role="presentation" width="100%" cellspacing="0" cellpadding="0" style="background:#f8f7f2;border:1px solid #e9e4d9;border-radius:12px;">
              <tr><td style="padding:16px 18px 6px;color:#7a807b;font-size:11px;letter-spacing:1px;text-transform:uppercase;">Order</td></tr>
              <tr><td style="padding:0 18px 14px;color:#263b35;font-size:15px;font-weight:600;">#${safeOrderNumber}</td></tr>
              <tr><td style="padding:0 18px 6px;color:#7a807b;font-size:11px;letter-spacing:1px;text-transform:uppercase;">Carrier</td></tr>
              <tr><td style="padding:0 18px 14px;color:#263b35;font-size:15px;">${safeCarrier}</td></tr>
              <tr><td style="padding:0 18px 6px;color:#7a807b;font-size:11px;letter-spacing:1px;text-transform:uppercase;">Tracking ID</td></tr>
              <tr><td style="padding:0 18px 18px;color:#263b35;font-size:15px;font-weight:600;word-break:break-all;">${safeTrackingNumber}</td></tr>
            </table>
          </td></tr>
          <tr><td align="center" style="padding:0 28px 28px;">
            <a href="${safeTrackingUrl}" style="display:inline-block;padding:14px 24px;border-radius:8px;background:#174b3b;color:#fff;text-decoration:none;font-size:14px;font-weight:700;">Track your order</a>
          </td></tr>
          <tr><td style="padding:18px 28px;border-top:1px solid #eee8dd;text-align:center;color:#77807b;font-size:12px;line-height:1.6;">Thank you for choosing HUME Fragrance.<br />For help, contact <a href="mailto:support@humefragrance.com" style="color:#174b3b;">support@humefragrance.com</a>.</td></tr>
        </table>
      </td></tr>
    </table>
  </body>
</html>`,
    });

    if (result.status === "dry_run") return "dry_run";
    if (result.status === "pending") return "pending";
    if (result.status === "sent") return result.deduped ? "already_sent" : "sent";
    return result.credentialError ?? "failed";
  } catch (error) {
    console.error("Failed to send order shipping update email:", error);
    return "failed";
  }
}
