import { z } from "zod";
import { normalizeIndianMobile } from "./phone";

export const MAGIC_PAYMENT_METHOD = "Razorpay Magic Checkout";
export const MAGIC_CHECKOUT_SCRIPT = "https://checkout.razorpay.com/v1/magic-checkout.js";
export const isMagicCheckoutOrder = (order: { paymentMethod?: string | null }) => order.paymentMethod === MAGIC_PAYMENT_METHOD;
export function magicCartSelectionKey(items: Array<{ id: string; quantity: number; isGift?: boolean; kitSelections?: Array<{ id: string }>; sampleSelections?: Array<{ id: string }> }>) {
  return JSON.stringify(items.filter(item => !item.isGift).map(item => JSON.stringify({ id: item.id, quantity: item.quantity, kit: item.kitSelections?.map(s => s.id) || [], samples: item.sampleSelections?.map(s => s.id) || [] })).sort());
}
export function isLocalMagicCheckoutPreview(host: string, env: Record<string, string | undefined> = process.env) {
  if (env.NODE_ENV !== "development" || env.HUME_MAGIC_CHECKOUT_PREVIEW !== "true") return false;
  return /^(?:localhost|127\.0\.0\.1|\[::1\])(?::\d{1,5})?$/i.test(host);
}
export function magicOrderReadyForFulfillment(order: { capturedPaymentAmount?: string | number | null; paymentCapturedAt?: Date | null; grandTotal?: string | number | null; fullName?: string | null; phone?: string | null; addressLine1?: string | null; city?: string | null; state?: string | null; pincode?: string | null }) {
  const expected = Math.round(Number(order.grandTotal) * 100);
  return expected >= 100 && Boolean(order.paymentCapturedAt) && Math.round(Number(order.capturedPaymentAmount) * 100) === expected && Boolean(order.fullName?.trim() && order.addressLine1?.trim() && order.city?.trim() && order.state?.trim()) && /^[6-9]\d{9}$/.test(normalizeIndianMobile(order.phone || "")) && /^[1-9]\d{5}$/.test(order.pincode || "");
}

/** Server-only rollout decisions. A missing confirmation or key fails closed. */
export function magicCheckoutReadiness(env: Record<string, string | undefined> = process.env) {
  if (env.RAZORPAY_MAGIC_CHECKOUT_READY !== "true") return "Magic Checkout must be activated for this environment";
  const mode = env.RAZORPAY_MAGIC_CHECKOUT_MODE || "test";
  if (mode !== "test" && mode !== "live") return "Invalid Magic Checkout environment";
  if (!env.RAZORPAY_KEY_SECRET || !env.RAZORPAY_KEY_ID?.startsWith(`rzp_${mode}_`)) return `Magic Checkout requires matching ${mode} credentials`;
  if (mode === "live" && env.RAZORPAY_MAGIC_CHECKOUT_LIVE_CONFIRMED !== "true") return "Confirm live Magic Checkout enablement and pricing before activation";
  return null;
}

export function magicCheckoutLineItems(order: {
  grandTotal: string | number | null; shippingFee: string | number | null;
  cartSnapshot: Array<{ id: string; name: string; size?: string; price: number; quantity: number; image?: string; isGift?: boolean; sampleSelections?: Array<{ name: string }>; kitSelections?: Array<{ name: string }> }>;
}, origin: string) {
  const total = Math.round(Number(order.grandTotal) * 100);
  const shipping = Math.round(Number(order.shippingFee || 0) * 100);
  const merchandise = total - shipping;
  if (!Number.isSafeInteger(total) || total < 100 || !Number.isSafeInteger(shipping) || shipping < 0 || merchandise < 0) throw new Error("Invalid Magic Checkout total");
  const line_items = order.cartSnapshot.map(item => {
    const price = item.isGift ? 0 : Math.round(item.price * 100);
    if (!Number.isSafeInteger(price) || price < 0 || !Number.isSafeInteger(item.quantity) || item.quantity < 1) throw new Error("Invalid Magic Checkout item");
    const selections = item.sampleSelections || item.kitSelections || [];
    let image: URL;
    try { image = new URL(item.image || "/icon.png", origin); } catch { image = new URL("/icon.png", origin); }
    if (!/^https?:$/.test(image.protocol)) image = new URL("/icon.png", origin);
    return {
      sku: item.id.slice(0, 255), variant_id: `${item.id}:${item.size || "default"}`.slice(0, 255),
      name: item.name.slice(0, 255), description: [item.size, ...selections.map(s => s.name)].filter(Boolean).join(" · ").slice(0, 1000),
      price, offer_price: price, quantity: item.quantity, image_url: image.toString(),
    };
  });
  const gross = line_items.reduce((sum, item) => sum + item.price * item.quantity, 0);
  if (!line_items.length || !Number.isSafeInteger(gross) || merchandise > gross || gross <= 0) throw new Error("Magic Checkout pricing needs review");
  // Allocate the already validated discount in paise, including quantities that
  // do not divide evenly. Provider line totals must exactly equal our quote.
  const shares = line_items.map((item, index) => {
    const weighted = BigInt(item.price * item.quantity) * BigInt(merchandise);
    return { index, net: Number(weighted / BigInt(gross)), remainder: weighted % BigInt(gross) };
  });
  const remainder = merchandise - shares.reduce((sum, share) => sum + share.net, 0);
  [...shares].sort((a, b) => a.remainder === b.remainder ? a.index - b.index : a.remainder > b.remainder ? -1 : 1).slice(0, remainder).forEach(share => { share.net++; });
  const discounted = line_items.flatMap((item, index) => {
    const unit = Math.floor(shares[index].net / item.quantity), extra = shares[index].net % item.quantity;
    return [
      ...(item.quantity > extra ? [{ ...item, offer_price: unit, quantity: item.quantity - extra }] : []),
      ...(extra ? [{ ...item, variant_id: `${item.variant_id.slice(0, 230)}:rounding`, offer_price: unit + 1, quantity: extra }] : []),
    ];
  });
  return { line_items_total: merchandise, line_items: discounted, shipping_fee: shipping };
}

const addressSchema = z.object({
  name: z.string().trim().min(1).max(255), contact: z.string().max(50).optional(),
  line1: z.string().trim().min(1).max(2000), line2: z.string().max(2000).nullish(),
  city: z.string().trim().min(1).max(255), state: z.string().trim().min(1).max(255),
  zipcode: z.string().regex(/^[1-9]\d{5}$/), country: z.string().regex(/^in$/i),
});

/** Use only an authenticated server-to-server Orders API response here. */
export function verifiedMagicOrderDetails(raw: unknown, expected: { id: string; orderNumber: string; razorpayOrderId: string | null; grandTotal: string | number | null; shippingFee: string | number | null }) {
  const provider = z.object({
    id: z.string(), receipt: z.string(), currency: z.literal("INR"), amount: z.coerce.number().int(),
    cod_fee: z.coerce.number().int().optional(), shipping_fee: z.coerce.number().int(),
    notes: z.object({ humeOrderId: z.string(), humeCheckout: z.literal("magic") }),
    customer_details: z.object({ contact: z.string().max(50).optional(), email: z.string().email().max(255).nullish().or(z.literal("")), shipping_address: addressSchema }),
  }).parse(raw);
  if (provider.id !== expected.razorpayOrderId || provider.receipt !== expected.orderNumber || provider.notes.humeOrderId !== expected.id || provider.amount !== Math.round(Number(expected.grandTotal) * 100) || provider.shipping_fee !== Math.round(Number(expected.shippingFee || 0) * 100) || (provider.cod_fee || 0) !== 0) throw new Error("Magic Checkout order or amount mismatch");
  const customer = provider.customer_details, address = customer.shipping_address;
  const phone = normalizeIndianMobile(address.contact || customer.contact || "");
  if (!/^[6-9]\d{9}$/.test(phone)) throw new Error("Magic Checkout mobile number is incomplete");
  return { fullName: address.name, phone, email: customer.email || "", addressLine1: address.line1, addressLine2: address.line2 || "", city: address.city, state: address.state, pincode: address.zipcode };
}

const bounded = (max: number) => z.string().max(max).optional();
const abandonedAddress = z.object({ First_name: bounded(255), Last_name: bounded(255), Name: bounded(255), Address1: bounded(2000), Address2: bounded(2000), City: bounded(255), Province: bounded(255), Zip: bounded(20), Phone: bounded(50), Country_code: bounded(8) });
export const magicAbandonmentSchema = z.object({
  platform: bounded(50),
  token: z.string().min(1).max(255), cart_token: bounded(255), currency: z.literal("INR"),
  email: bounded(255), phone: bounded(50), line_items_total: z.coerce.number().int().min(0).max(100000000),
  line_items: z.array(z.object({ name: z.string().max(255), price: z.number().int().min(0).max(10000000), quantity: z.number().int().min(1).max(100), sku: bounded(255), product_id: bounded(255), variant_title: bounded(255) })).max(40),
  customer: z.object({ email: bounded(255), first_name: bounded(255), last_name: bounded(255), Shipping_address: abandonedAddress.optional() }).optional(),
  utm_parameters: z.object({ utm_source: bounded(120), utm_medium: bounded(120), utm_campaign: bounded(180), utm_term: bounded(180), utm_content: bounded(180) }).optional(),
});
