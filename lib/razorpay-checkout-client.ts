import { MAGIC_CHECKOUT_SCRIPT } from "./magic-checkout";

type Constructor = NonNullable<Window["Razorpay"]>;
type Mode = "standard" | "magic";
const scripts = new Map<Mode, Promise<Constructor>>();
let queue: Promise<unknown> = Promise.resolve();

/** Both SDKs assign window.Razorpay. Serialize loading and retain each constructor. */
export function loadRazorpayCheckout(mode: Mode): Promise<Constructor> {
  if (typeof window === "undefined") return Promise.reject(new Error("Payment requires a browser"));
  const cached = scripts.get(mode);
  if (cached) return cached;
  const pending = queue.catch(() => {}).then(() => new Promise<Constructor>((resolve, reject) => {
    const script = document.createElement("script");
    script.src = mode === "magic" ? MAGIC_CHECKOUT_SCRIPT : "https://checkout.razorpay.com/v1/checkout.js";
    script.async = true;
    script.dataset.humePaymentSdk = mode;
    const timer = window.setTimeout(() => fail(), 10000);
    function fail() {
      window.clearTimeout(timer); script.onload = null; script.onerror = null; script.remove();
      reject(new Error("Secure payment could not load. Please retry."));
    }
    script.onerror = fail;
    script.onload = () => {
      window.clearTimeout(timer); script.onload = null; script.onerror = null;
      if (!window.Razorpay) { fail(); return; }
      resolve(window.Razorpay);
    };
    document.body.appendChild(script);
  }));
  scripts.set(mode, pending);
  queue = pending;
  void pending.catch(() => { if (scripts.get(mode) === pending) scripts.delete(mode); });
  return pending;
}
