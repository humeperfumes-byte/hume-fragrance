"use client";

import { useEffect, useRef, useState } from "react";
import type { CartItem } from "@/context/CartContext";
import { checkoutFetch } from "@/lib/checkout-fetch";
import { MAGIC_PAYMENT_METHOD, magicCartSelectionKey } from "@/lib/magic-checkout";
import { loadRazorpayCheckout } from "@/lib/razorpay-checkout-client";
import type { CheckoutEvent } from "@/lib/checkout-activity";
import { PAYMENT_RECOVERY_EVENT, clearPaymentRecovery, readPaymentRecovery, savePaymentRecovery, shouldBlockAnotherPayment } from "@/lib/payment-recovery";

export type CartCheckoutInput = {
  items: CartItem[];
  appliedCouponCode?: string;
  grandTotal: number;
  shippingFee: number;
  preview: boolean;
  onOpened: () => void;
  onClosed: () => void;
  onConfirmed: (path: string, clearBag?: boolean) => void;
  onStandardCheckout: (path: string) => void;
};

function localPath(value: unknown, prefix: "checkout" | "order") {
  return typeof value === "string" && new RegExp(`^/${prefix}/[A-Za-z0-9_-]{32,128}$`).test(value) ? value : "";
}

function attribution() {
  try {
    const raw = JSON.parse(window.localStorage.getItem("hume_first_touch_source") || "{}");
    const fields: Record<string, string> = { source: "acquisitionSource", category: "acquisitionCategory", referrerHost: "acquisitionReferrerHost", utmSource: "utmSource", utmMedium: "utmMedium", utmCampaign: "utmCampaign", utmTerm: "utmTerm", utmContent: "utmContent" };
    const limits: Record<string, number> = { source: 100, category: 50, referrerHost: 255, utmSource: 120, utmMedium: 120, utmCampaign: 180, utmTerm: 180, utmContent: 180 };
    return Object.fromEntries(Object.entries(fields).filter(([key]) => typeof raw?.[key] === "string").map(([key, field]) => [field, raw[key].slice(0, limits[key])]));
  } catch { return {}; }
}

/** Opens the hosted window on the current storefront page, using owned server APIs. */
export function useCartMagicCheckout() {
  const [busy, setBusy] = useState(false);
  const [problem, setProblem] = useState("");
  const [resumePath, setResumePath] = useState("");
  const locked = useRef(false);
  const paid = useRef(false);
  const disposed = useRef(false);
  const activeWindow = useRef<InstanceType<NonNullable<Window["Razorpay"]>> | null>(null);
  const windowTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    disposed.current = false;
    const recoveryChanged = () => { if (!shouldBlockAnotherPayment(readPaymentRecovery(window.localStorage))) paid.current = false; };
    window.addEventListener(PAYMENT_RECOVERY_EVENT, recoveryChanged);
    return () => {
      disposed.current = true;
      window.removeEventListener(PAYMENT_RECOVERY_EVENT, recoveryChanged);
      if (windowTimer.current) clearTimeout(windowTimer.current);
      activeWindow.current?.close?.();
    };
  }, []);

  const openStandardCheckout = async (input: CartCheckoutInput) => {
    if (locked.current || disposed.current) return;
    if (paid.current || shouldBlockAnotherPayment(readPaymentRecovery(window.localStorage))) {
      setProblem("Payment confirmation is pending. Do not pay again; continue your saved checkout.");
      input.onClosed(); return;
    }
    locked.current = true; setBusy(true); setProblem("");
    try {
      const previous = readPaymentRecovery(window.localStorage);
      const sessionResponse = await checkoutFetch("/api/checkout-session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cart: input.items, appliedCouponCode: input.appliedCouponCode, resumePaymentOrderId: previous?.orderId, ...attribution() }) });
      const session = await sessionResponse.json();
      if (sessionResponse.status === 409 && session.cartMismatch?.savedCheckoutPath) {
        input.onStandardCheckout("/checkout");
        return;
      }
      if (sessionResponse.ok && session.confirmed && localPath(session.orderPath, "order")) {
        clearPaymentRecovery(window.localStorage);
        input.onConfirmed(session.orderPath, !!previous?.items && magicCartSelectionKey(previous.items) === magicCartSelectionKey(input.items));
        return;
      }
      const path = localPath(session.path, "checkout");
      if (!sessionResponse.ok || !path) throw new Error(session.error || "Could not restore your checkout. Please retry.");
      setResumePath(path);
      const response = await checkoutFetch("/api/magic-checkout/fallback", { method: "POST", headers: { "Content-Type": "application/json", "x-hume-checkout-token": path.slice("/checkout/".length) }, body: "{}" });
      const data = await response.json();
      if (!response.ok || data.path !== `${path}?checkout=standard`) throw new Error(data.error || "Could not confirm that switching checkout is safe. Continue your saved checkout.");
      if (!disposed.current) input.onStandardCheckout(data.path);
    } catch (error) {
      if (!disposed.current) { setProblem(error instanceof Error ? error.message : "Could not restore checkout. Continue your saved checkout."); input.onClosed(); }
    } finally { locked.current = false; if (!disposed.current) setBusy(false); }
  };

  const start = async (input: CartCheckoutInput) => {
    if (locked.current || disposed.current) return;
    setProblem("");
    if (paid.current || shouldBlockAnotherPayment(readPaymentRecovery(window.localStorage))) {
      setProblem("Payment confirmation is pending. Do not pay again; continue your saved checkout.");
      input.onClosed();
      return;
    }
    if (input.preview) {
      setProblem("Local preview only. Use the Magic Checkout test site to open secure delivery and payment.");
      input.onClosed();
      return;
    }
    locked.current = true;
    setBusy(true);
    let verifying = false;
    let finished = false;
    const finish = (message = "", reopen = true) => {
      if (finished) return;
      finished = true;
      if (windowTimer.current) clearTimeout(windowTimer.current);
      activeWindow.current = null;
      locked.current = false;
      if (disposed.current) return;
      setBusy(false);
      setProblem(message);
      if (reopen) input.onClosed();
    };
    try {
      const previous = readPaymentRecovery(window.localStorage);
      const [sdkResult, sessionResult] = await Promise.allSettled([
        loadRazorpayCheckout("magic"),
        checkoutFetch("/api/checkout-session", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ cart: input.items, appliedCouponCode: input.appliedCouponCode, resumePaymentOrderId: previous?.orderId, ...attribution() }) }),
      ]);
      if (sessionResult.status === "rejected") throw sessionResult.reason;
      const sessionResponse = sessionResult.value;
      const session = await sessionResponse.json();
      if (disposed.current) { finish("", false); return; }
      if (sessionResponse.status === 409 && session.cartMismatch?.savedCheckoutPath) {
        finish("", false);
        if (!disposed.current) input.onStandardCheckout("/checkout");
        return;
      }
      if (sessionResponse.ok && session.confirmed && localPath(session.orderPath, "order")) {
        clearPaymentRecovery(window.localStorage); setResumePath(""); finish("", false);
        input.onConfirmed(session.orderPath, !!previous?.items && magicCartSelectionKey(previous.items) === magicCartSelectionKey(input.items));
        return;
      }
      const path = localPath(session.path, "checkout");
      if (!sessionResponse.ok || !path) throw new Error(session.error || "Could not prepare your checkout. Please retry.");
      setResumePath(path);
      if (sdkResult.status === "rejected") throw sdkResult.reason;
      const RazorpayCheckout = sdkResult.value;
      const token = path.slice("/checkout/".length);
      const headers = { "Content-Type": "application/json", "x-hume-checkout-token": token };
      const response = await checkoutFetch("/api/magic-checkout/start", {
        method: "POST", headers,
        body: JSON.stringify({ checkout: { cartSnapshot: input.items, details: {}, checkoutChannel: "razorpay", paymentMethod: MAGIC_PAYMENT_METHOD, status: "payment_pending", appliedCouponCode: input.appliedCouponCode, grandTotal: input.grandTotal, shippingFee: input.shippingFee } }),
      });
      const order = await response.json();
      const orderPath = localPath(order.orderPath, "order");
      if (response.ok && order.confirmed && orderPath) {
        clearPaymentRecovery(window.localStorage);
        setResumePath("");
        finish("", false);
        if (!disposed.current) input.onConfirmed(orderPath, !!previous?.items && magicCartSelectionKey(previous.items) === magicCartSelectionKey(input.items));
        return;
      }
      if (!response.ok) {
        if (order.safeToUseStandard === true) {
          finish("", false);
          if (!disposed.current) input.onStandardCheckout(`${path}?checkout=standard`);
          return;
        }
        throw new Error(order.error || "Could not prepare payment. Your checkout is saved; please retry.");
      }
      if (!order.magicCheckout || !order.key || !order.order_id || !order.orderId || !order.orderNumber || !order.checkoutSessionId || !orderPath || !Number.isSafeInteger(order.amount) || order.amount < 100 || order.currency !== "INR") throw new Error("Could not confirm the payment setup. Continue your saved checkout before paying.");
      if (disposed.current) { finish("", false); return; }
      window.localStorage.setItem("hume_checkout_session_id", order.checkoutSessionId);
      const recovery = { orderId: order.orderId, orderNumber: order.orderNumber, grandTotal: order.amount / 100, createdAt: new Date().toISOString(), items: input.items };
      savePaymentRecovery(window.localStorage, { ...recovery, status: "payment_pending" });
      const activity = (...events: CheckoutEvent[]) => {
        void checkoutFetch("/api/checkout-session/activity", { method: "POST", headers, body: JSON.stringify({ events: events.map(event => ({ event })) }) }, 10000).catch(() => {});
        const eventTypes: Partial<Record<CheckoutEvent, string>> = { place_order_clicked: "checkout_razorpay_clicked", payment_prepared: "checkout_razorpay_order_created", payment_window_opened: "checkout_razorpay_popup_opened", payment_window_closed: "checkout_razorpay_dismissed", payment_failed: "checkout_razorpay_payment_failed", payment_callback_verified: "checkout_razorpay_verified", verification_failed: "checkout_razorpay_verify_failed" };
        for (const event of events) {
          if (!eventTypes[event]) continue;
          void checkoutFetch("/api/cart-events", { method: "POST", headers, keepalive: true, body: JSON.stringify({ sessionId: order.checkoutSessionId, eventType: eventTypes[event], path: window.location.pathname, quantity: input.items.length, payload: { source: "cart", subtotal: input.items.reduce((total, item) => total + item.price * item.quantity, 0), shippingFee: input.shippingFee, grandTotal: order.amount / 100, itemCount: input.items.length, localOrderId: order.orderId, orderNumber: order.orderNumber, razorpayOrderId: order.order_id } }) }, 10000).catch(() => {});
        }
      };
      const checkout = new RazorpayCheckout({
        key: order.key, one_click_checkout: true, show_coupons: false,
        amount: order.amount, currency: "INR", order_id: order.order_id,
        name: "HUME Fragrance", description: `Order ${order.orderNumber}`,
        image: `${window.location.origin}/icon.png`, prefill: {},
        notes: { humeOrderId: order.orderId, humeOrderNumber: order.orderNumber },
        theme: { color: "#171717" },
        modal: { ondismiss: () => { if (!verifying) { activity("payment_window_closed"); finish(); } } },
        handler: async result => {
          if (verifying || finished) return;
          verifying = true;
          paid.current = true;
          // Mark recovery before verification so an uncertain response cannot start another payment.
          try { savePaymentRecovery(window.localStorage, { ...recovery, status: "verified_pending_save" }); } catch { /* Keep the in-memory payment guard and server capability. */ }
          try {
            const verified = await checkoutFetch("/api/verify-payment", { method: "POST", headers, body: JSON.stringify(result) }, 30000, "Payment confirmation is taking longer than expected. Do not pay again; continue your saved checkout.");
            const data = await verified.json();
            const confirmedPath = localPath(data.orderPath, "order");
            if (!verified.ok || !data.success || !confirmedPath) throw new Error(data.error || "Payment confirmation is pending. Do not pay again; continue your saved checkout.");
            activity("payment_callback_verified");
            const flyerCity = window.sessionStorage.getItem("hume_flyer_city"), flyerQrId = window.sessionStorage.getItem("hume_flyer_qr_id");
            if (flyerCity || flyerQrId) void checkoutFetch("/api/analytics/flyers", { method: "POST", headers, body: JSON.stringify({ city: flyerCity || "ahmedabad", targetPage: window.sessionStorage.getItem("hume_flyer_target") || "perfumes", eventType: "order_complete", couponCode: window.sessionStorage.getItem("hume_flyer_coupon"), sessionId: order.checkoutSessionId, orderId: order.orderNumber, revenue: order.amount, qrId: flyerQrId || undefined }) }, 10000).catch(() => {});
            clearPaymentRecovery(window.localStorage);
            setResumePath("");
            finish("", false);
            if (!disposed.current) input.onConfirmed(confirmedPath);
          } catch (error) {
            activity("verification_failed");
            const message = error instanceof Error ? error.message : "Payment confirmation is pending.";
            finish(/do not pay again/i.test(message) ? message : `${message} Do not pay again; continue your saved checkout.`);
          }
        },
      });
      checkout.on("payment.failed", result => {
        if (verifying || finished) return;
        activity("payment_failed");
        // Razorpay retains its own retry UI. Keep the cart locked until it closes.
        setProblem(result.error?.description || "Payment failed. Retry in the secure window or close it to return to your bag.");
      });
      activeWindow.current = checkout;
      checkout.open();
      input.onOpened();
      activity("opened", "place_order_clicked", "full_selected", "payment_prepared", "payment_window_opened");
      windowTimer.current = setTimeout(() => {
        if (verifying || finished) return;
        const visible = Array.from(document.querySelectorAll<HTMLIFrameElement>('iframe[src*="razorpay"]')).some(frame => {
          const bounds = frame.getBoundingClientRect();
          return bounds.width > 0 && bounds.height > 0 && window.getComputedStyle(frame).visibility !== "hidden";
        });
        if (!visible) { activity("payment_window_missing"); finish("", false); checkout.close?.(); void openStandardCheckout(input); }
      }, 20000);
    } catch {
      const checkout = activeWindow.current;
      finish("", false);
      checkout?.close?.();
      await openStandardCheckout(input);
    }
  };
  return { start, openStandardCheckout, busy, problem, resumePath };
}
