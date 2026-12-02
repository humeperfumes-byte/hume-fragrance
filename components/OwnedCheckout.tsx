"use client";
import { useEffect, useRef, useState } from "react";
import { useCart, type CartItem } from "@/context/CartContext";
import { isCodEligible } from "@/lib/cod-policy";
import CheckoutClient from "./CheckoutClient";
import CheckoutLoading from "./CheckoutLoading";
export type OwnedCheckoutData = { token: string; id: string; orderId: string; orderNumber: string; cart: CartItem[]; details: Record<string, string>; paymentPending: boolean; resumed?: boolean; appliedCouponCode?: string | null; savedSubtotal?: number; savedDiscount?: number; savedCodFee?: number; savedTotal?: number; savedShippingFee?: number; expectedPaymentMinor?: number; paymentMode?: "full" | "partial_cod"; magicCheckout?: boolean };
export default function OwnedCheckout({ session, standardCheckout = false }: { session: OwnedCheckoutData; standardCheckout?: boolean }) {
  const { hydrated, restoreItems, setAppliedCouponCode } = useCart();
  const once = useRef(false);
  const [ready, setReady] = useState(false);
  const [message, setMessage] = useState("");
  const allowPaymentChoice = !session.magicCheckout;
  const [mode, setMode] = useState<"full" | "partial_cod">(() => {
    if (!allowPaymentChoice) return "full";
    if (session.paymentMode) return session.paymentMode;
    if (typeof window !== "undefined") {
      try {
        const choice = JSON.parse(window.localStorage.getItem("hume_checkout_payment_choice_v1") || "null");
        if (choice?.sessionId === session.id && choice.mode === "partial_cod") return "partial_cod";
      } catch { /* Use the default if the saved preference is invalid. */ }
    }
    return "full";
  });
  const [switching, setSwitching] = useState(false);
  useEffect(() => {
    if (!hydrated || once.current) return;
    once.current = true;
    restoreItems(session.cart);
    if (!session.paymentPending && session.appliedCouponCode !== undefined) setAppliedCouponCode(session.appliedCouponCode);
    let restoredDetails = session.details;
    // A quick app-router back navigation can beat the final keepalive save.
    // Use local fields only for this exact unfinished session, never an order
    // or another customer's checkout.
    if (!session.paymentPending && window.localStorage.getItem("hume_checkout_session_id") === session.id) {
      try {
        const local = JSON.parse(window.localStorage.getItem("hume_checkout_details_v1") || "{}");
        if (local && typeof local === "object" && !Array.isArray(local)) restoredDetails = { ...session.details, ...Object.fromEntries(Object.entries(local).filter((entry): entry is [string, string] => Object.hasOwn(session.details, entry[0]) && typeof entry[1] === "string")) };
      } catch { /* Keep the server snapshot if the local draft is invalid. */ }
    }
    window.localStorage.setItem("hume_checkout_session_id", session.id);
    if (session.paymentMode) window.localStorage.setItem("hume_payment_recovery_mode_v1", session.paymentMode);
    if (Object.keys(restoredDetails).length) window.localStorage.setItem("hume_checkout_details_v1", JSON.stringify(restoredDetails));
    setReady(true);
  }, [hydrated, restoreItems, setAppliedCouponCode, session]);
  useEffect(() => { if (session.paymentMode) setMode(session.paymentMode); }, [session.paymentMode]);
  const chooseMode = async (next: "full" | "partial_cod") => {
    if (!allowPaymentChoice || switching || next === mode) return;
    if (!session.paymentPending) {
      setMode(next);
      window.localStorage.setItem("hume_payment_recovery_mode_v1", next);
      window.localStorage.setItem("hume_checkout_payment_choice_v1", JSON.stringify({ sessionId: session.id, mode: next }));
      return;
    }
    setSwitching(true); setMessage("");
    try {
      const response = await fetch("/api/account/checkout/resume", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ orderId: session.orderId, paymentMode: next }), signal: AbortSignal.timeout(30000) });
      const result = await response.json();
      if (!response.ok || !result.path) throw new Error(result.error || "Could not change payment option");
      window.localStorage.setItem("hume_payment_recovery_mode_v1", next);
      // Reload the frozen server amount and any renewed owner capability together.
      window.location.assign(result.path);
    } catch (error) { setMessage(error instanceof Error ? error.message : "Please try changing your payment option again"); }
    finally { setSwitching(false); }
  };
  if (!ready) return <CheckoutLoading title="Welcome back to checkout" description="Restoring your bag and saved details." />;
  const paymentOptions = (baseTotal: number) => allowPaymentChoice && isCodEligible(baseTotal) ? <aside className="rounded-[1.15rem] border border-[#ececf2] bg-white p-3 shadow-[0_10px_30px_rgba(20,20,30,0.045)] sm:p-4" aria-label="Choose payment option" aria-live="polite">
      <h2 className="text-sm font-semibold tracking-tight text-[#171717]">Choose how to pay</h2>
      {message && <p role="alert" className="mt-2 text-sm text-[#8b4b35]">{message}</p>}
      <div className="mt-3 grid gap-2 md:grid-cols-2">
        {(["full", "partial_cod"] as const).filter(option => (option === "full" || mode === "partial_cod" || isCodEligible(baseTotal))).map(option => {
          const selected = mode === option;
          return <button
            key={option}
            type="button"
            aria-pressed={selected}
            disabled={switching}
            onClick={() => void chooseMode(option)}
            className={`flex min-h-[7rem] flex-col items-stretch rounded-xl border px-3 py-3 text-left transition focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#173e30] disabled:cursor-wait disabled:opacity-60 ${selected ? "border-[#547a68] bg-[#f3f8f5] shadow-[inset_0_0_0_1px_rgba(84,122,104,0.12)]" : "border-[#e7e7e8] bg-[#fbfbfc] hover:border-[#cdd8d1] hover:bg-white"}`}
          >
            <span className="flex w-full items-center justify-between gap-2">
              <span aria-hidden="true" className={`flex h-[18px] w-[18px] shrink-0 items-center justify-center rounded-full border ${selected ? "border-[#315b47]" : "border-[#c7c9cc] bg-white"}`}>
                {selected && <span className="h-2.5 w-2.5 rounded-full bg-[#315b47]" />}
              </span>
              {selected && <span className="rounded-full bg-[#e4eee8] px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.08em] text-[#315b47]">Selected</span>}
            </span>
            <span className="mt-2 block text-[13px] font-semibold leading-5 text-[#202321]">{option === "full" ? "Pay in full" : "20% advance + COD"}</span>
            <span className="mt-0.5 block text-[11px] leading-4 text-[#777c78]">{option === "full" ? "UPI, cards & netbanking" : "20% now · 80% on delivery"}</span>
            {option === "partial_cod" && <span className="mt-1 block text-[10px] font-medium text-[#8b7652]">₹50 COD fee applies</span>}
          </button>;
        })}
      </div>
      {switching && <p role="status" className="mt-2 text-xs text-[#777c78]">Updating payment option…</p>}
    </aside> : null;
  return <CheckoutClient preferStandard={standardCheckout} paymentOptions={paymentOptions} paymentMode={allowPaymentChoice ? mode : "full"} paymentBlocked={switching} secureSession={{ token: session.token, id: session.id, orderId: session.orderId, orderNumber: session.orderNumber, savedSubtotal: session.savedSubtotal, savedDiscount: session.savedDiscount, savedCodFee: session.savedCodFee, savedTotal: session.savedTotal, savedShippingFee: session.savedShippingFee, expectedPaymentMinor: session.expectedPaymentMinor, magicCheckout: session.magicCheckout }} />;
}
