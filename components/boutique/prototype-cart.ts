import { PRODUCT_BY_ID } from "./catalog";

export const PROTOTYPE_CART_KEY = "hume:boutique-prototype:cart:v1";
export const MAX_PROTOTYPE_QUANTITY = 10;
export type PrototypeCartItem = { productId: string; quantity: number };

export function readPrototypeCart(raw: string | null): PrototypeCartItem[] {
  if (!raw) return [];
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    const quantities = new Map<string, number>();
    for (const entry of parsed) {
      if (!entry || typeof entry !== "object") continue;
      const { productId, quantity } = entry;
      if (typeof productId !== "string" || !PRODUCT_BY_ID.has(productId) || typeof quantity !== "number" || !Number.isFinite(quantity) || quantity < 1) continue;
      quantities.set(productId, Math.min(MAX_PROTOTYPE_QUANTITY, (quantities.get(productId) ?? 0) + Math.floor(quantity)));
    }
    return [...quantities].map(([productId, quantity]) => ({ productId, quantity }));
  } catch {
    return [];
  }
}

export function setPrototypeQuantity(items: PrototypeCartItem[], productId: string, quantity: number): PrototypeCartItem[] {
  if (!PRODUCT_BY_ID.has(productId) || !Number.isFinite(quantity)) return items;
  const nextQuantity = Math.max(0, Math.min(MAX_PROTOTYPE_QUANTITY, Math.floor(quantity)));
  if (nextQuantity === 0) return items.filter((item) => item.productId !== productId);
  const existing = items.find((item) => item.productId === productId);
  return existing
    ? items.map((item) => item.productId === productId ? { ...item, quantity: nextQuantity } : item)
    : [...items, { productId, quantity: nextQuantity }];
}

export function prototypeCartTotal(items: PrototypeCartItem[]): number {
  return items.reduce((total, item) => total + (PRODUCT_BY_ID.get(item.productId)?.price ?? 0) * item.quantity, 0);
}
