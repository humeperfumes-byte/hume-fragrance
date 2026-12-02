"use client";

import Link from "next/link";
import AccountRewards from "@/components/growth/AccountRewards";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { FormEvent, useCallback, useEffect, useMemo, useState } from "react";
import { checkoutFetch } from "@/lib/checkout-fetch";
import SiteLoading from "@/components/SiteLoading";
import PendingCheckoutCard from "@/components/PendingCheckoutCard";
import {
  Check,
  ChevronRight,
  Clock3,
  CreditCard,
  KeyRound,
  LogOut,
  Mail,
  MapPin,
  MessageCircle,
  PackageSearch,
  ReceiptText,
  RefreshCw,
  ShoppingBag,
  Smartphone,
  Truck,
  UserRound,
  WalletCards,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  InputOTP,
  InputOTPGroup,
  InputOTPSlot,
} from "@/components/ui/input-otp";
import {
  Sheet,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from "@/components/ui/sheet";
import { formatINR } from "@/lib/currency";
import {
  clearStoredCustomerAccount,
  getStoredAccountLoginToken,
  getStoredCheckoutSessionId,
  persistCustomerAccountFromCheckout,
  persistCustomerAccountFromOtp,
  readStoredCheckoutDetails,
  readStoredCustomerAccount,
  type StoredCustomerAccount,
} from "@/lib/customer-account";
import { showNavigationLoadingToast } from "@/lib/navigation-loading";
import { buildPublicTrackingPath } from "@/lib/tracking-url";
import { cn } from "@/lib/utils";
import type { FragranceSelection } from "@/lib/discovery-set";
import { displayPhoneNumber } from "@/lib/phone";
import { useCart } from "@/context/CartContext";
import {
  PAYMENT_RECOVERY_MODE_KEY,
  savePaymentRecovery,
  readPaymentRecovery,
  shouldBlockAnotherPayment,
  type RecoveryPaymentMode,
} from "@/lib/payment-recovery";

type AccountOrderItem = {
  id: string;
  name: string;
  image?: string;
  inspiration?: string;
  size?: string;
  quantity: number;
  price: number;
  isGift?: boolean;
  kitSelections?: Array<{ id: string; name: string; inspiration?: string }>;
  sampleSelections?: FragranceSelection[];
};

type AccountOrder = {
  id: string;
  secureCheckout?: boolean;
  orderNumber: string;
  status: string;
  checkoutChannel: string;
  paymentMethod: string | null;
  shippingMethod: string | null;
  fulfillmentCarrier: string | null;
  trackingNumber: string | null;
  trackingUrl: string | null;
  trackingStatus: string | null;
  trackingLastCheckedAt: string | null;
  subtotal: number | null;
  shippingFee: number | null;
  grandTotal: number | null;
  codFee?: number | null;
  appliedCouponCode: string | null;
  cartSnapshot: AccountOrderItem[];
  giftItems: string[];
  createdAt: string;
  updatedAt: string;
  shippedAt: string | null;
  deliveredAt: string | null;
};

type AccountResponse = {
  ok?: boolean;
  profile?: Partial<StoredCustomerAccount> | null;
  orders?: AccountOrder[];
  error?: string;
};

type OtpRequestResponse = {
  ok?: boolean;
  requestId?: string;
  expiresInMinutes?: number;
  deliveryHint?: string;
  deliveryChannel?: "sms" | "email";
  dryRun?: boolean;
  error?: string;
};

type OtpVerifyResponse = {
  ok?: boolean;
  accountToken?: string;
  profile?: Partial<StoredCustomerAccount> & {
    sessionId: string;
    fullName: string;
    phone: string;
  };
  error?: string;
};

const OTP_RESEND_SECONDS = 30;

function formatDate(value?: string | null) {
  if (!value) return "Not available";
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return "Not available";
  return new Intl.DateTimeFormat("en-IN", {
    dateStyle: "medium",
    timeStyle: "short",
  }).format(date);
}

function titleStatus(status: string) {
  if (status === "processing") return "Order Confirmed";
  if (status === "payment_authorized") return "Payment being checked";
  return status
    .replace(/[_-]+/g, " ")
    .replace(/\b\w/g, (letter) => letter.toUpperCase());
}

function statusClass(status: string) {
  if (status.includes("delivered")) return "bg-emerald-50 text-emerald-800 border-emerald-200/80 shadow-xs";
  if (status.includes("failed")) return "bg-rose-50 text-rose-800 border-rose-200 shadow-xs";
  if (status.includes("pending") || status === "payment_authorized") return "bg-[#fef8ee] text-[#93631c] border-[#f4e2c4] shadow-xs";
  if (status.includes("whatsapp")) return "bg-sky-50 text-sky-800 border-sky-200";
  if (status.includes("processing") || status.includes("confirmed")) return "bg-[#faf4ec] text-[#80583b] border-[#e8d7c5] shadow-xs";
  if (status.includes("shipped")) return "bg-blue-50 text-blue-800 border-blue-200 shadow-xs";
  return "bg-stone-100 text-stone-700 border-stone-200";
}

function orderProgress(order: AccountOrder): number {
  if (order.status.includes("delivered") || order.deliveredAt) return 100;
  if (order.status.includes("shipped") || order.trackingNumber || order.shippedAt) return 72;
  if (order.status.includes("processing") || order.status.includes("confirmed")) return 38;
  if (["payment_pending", "payment_failed", "payment_authorized"].includes(order.status)) return 3;
  return 22;
}

function orderStage(order: AccountOrder): number {
  if (order.status.includes("delivered") || order.deliveredAt) return 4;
  if (order.status.includes("shipped") || order.trackingNumber || order.shippedAt) return 2;
  if (order.status.includes("processing") || order.status.includes("confirmed")) return 1;
  return 0;
}

function compactAddress(account: Partial<StoredCustomerAccount> | null) {
  if (!account) return "Address will appear after checkout.";
  return [
    account.addressLine1,
    account.addressLine2,
    [account.city, account.state, account.pincode].filter(Boolean).join(", "),
  ]
    .filter(Boolean)
    .join(", ");
}

export default function AccountClient() {
  const router = useRouter();
  const { addItem, clearCart } = useCart();
  const [account, setAccount] = useState<StoredCustomerAccount | null>(null);
  const [orders, setOrders] = useState<AccountOrder[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [loginIdentifier, setLoginIdentifier] = useState("");
  const [otpRequest, setOtpRequest] = useState<OtpRequestResponse | null>(null);
  const [otpCode, setOtpCode] = useState("");
  const [loginStatus, setLoginStatus] = useState<string | null>(null);
  const [loginError, setLoginError] = useState<string | null>(null);
  const [isRequestingOtp, setIsRequestingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [resendSeconds, setResendSeconds] = useState(0);
  const [otpShakeKey, setOtpShakeKey] = useState(0);
  const [selectedOrder, setSelectedOrder] = useState<AccountOrder | null>(null);
  const [resumingOrder, setResumingOrder] = useState<string | null>(null);
  const [paymentResumeError, setPaymentResumeError] = useState<{ orderId: string; message: string } | null>(null);

  const profileAddress = useMemo(() => compactAddress(account), [account]);
  const activeOrders = useMemo(
    () => orders.filter((order) => !["delivered", "complete", "cancelled", "refunded"].includes(order.status)).length,
    [orders],
  );
  const totalOrderValue = useMemo(
    () => orders.reduce((sum, order) => sum + Number(order.grandTotal || 0), 0),
    [orders],
  );

  const resumeOrderPayment = (order: AccountOrder, mode: RecoveryPaymentMode) => {
    if (order.secureCheckout) {
      if (resumingOrder) return;
      setResumingOrder(order.id);
      setPaymentResumeError(null);
      void fetch("/api/account/checkout/resume", { method: "POST", headers: { "Content-Type": "application/json" }, signal: AbortSignal.timeout(30000), body: JSON.stringify({ orderId: order.id, paymentMode: mode, accountToken: getStoredAccountLoginToken(window.localStorage) || undefined }) })
        .then(async response => { const result = await response.json(); if (!response.ok || !result.path) throw new Error(result.error || "Could not resume your order"); router.push(result.path); })
        .catch(error => setPaymentResumeError({ orderId: order.id, message: error instanceof Error ? error.message : "Could not resume your order" }))
        .finally(() => setResumingOrder(null));
      return;
    }
    if (shouldBlockAnotherPayment(readPaymentRecovery(window.localStorage))) {
      router.push("/checkout");
      return;
    }
    if (order.grandTotal === null) return;
    clearCart();
    order.cartSnapshot.forEach((item) => {
      addItem({
        id: item.id,
        name: item.name,
        inspiration: item.inspiration || "HUME Fragrance",
        category: "Perfume",
        image: item.image || "/images/logo.png",
        price: item.price,
        size: item.size,
        isGift: item.isGift,
        sampleSelections: item.sampleSelections,
        kitSelections: item.kitSelections,
      }, { openCart: false });
    });
    window.localStorage.setItem(PAYMENT_RECOVERY_MODE_KEY, mode);
    savePaymentRecovery(window.localStorage, {
      orderId: order.id,
      orderNumber: order.orderNumber,
      grandTotal: order.grandTotal,
      createdAt: order.createdAt,
      status: order.status === "payment_failed" ? "payment_failed" : "payment_pending",
      items: order.cartSnapshot.map((item) => ({
        id: item.id,
        name: item.name,
        inspiration: item.inspiration,
        size: item.size,
        image: item.image || "/images/logo.png",
        price: item.price,
        quantity: item.quantity,
        isGift: item.isGift,
      })),
    });
    router.push("/checkout");
  };

  const loadAccount = useCallback(async (silent = false) => {
    if (typeof window === "undefined") return;
    if (!silent) {
      setError(null);
      setIsLoading(true);
    }

    try {
      const storage = window.localStorage;
      const savedAccount = readStoredCustomerAccount(storage);
      const checkoutDetails = readStoredCheckoutDetails(storage);
      const accountToken =
        savedAccount?.accountLoginToken || getStoredAccountLoginToken(storage);
      const sessionId =
        savedAccount?.sessionId || getStoredCheckoutSessionId(storage);
      const hydratedAccount =
        savedAccount ||
        (checkoutDetails && sessionId
          ? persistCustomerAccountFromCheckout(storage, sessionId, checkoutDetails)
          : null);

      setAccount(hydratedAccount);

      const response = await checkoutFetch("/api/account", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          sessionId: sessionId || undefined,
          accountToken: accountToken || undefined,
        }),
      }, 20000, "Your account took too long to load. Please try again.");
      const data = (await response.json()) as AccountResponse;
      if (response.status === 401 && !accountToken) { setOrders([]); return; }
      if (!response.ok || !data.ok) {
        throw new Error(data.error || "Unable to load account.");
      }

      const serverProfile = data.profile;
      if (hydratedAccount && serverProfile) {
        const mergedAccount: StoredCustomerAccount = {
          ...hydratedAccount,
          sessionId: serverProfile.sessionId || hydratedAccount.sessionId,
          accountLoginToken: accountToken || hydratedAccount.accountLoginToken,
          fullName: serverProfile.fullName || hydratedAccount.fullName,
          phone: serverProfile.phone || hydratedAccount.phone,
          email: serverProfile.email || hydratedAccount.email,
          addressLine1: serverProfile.addressLine1 || hydratedAccount.addressLine1,
          addressLine2: serverProfile.addressLine2 || hydratedAccount.addressLine2,
          city: serverProfile.city || hydratedAccount.city,
          state: serverProfile.state || hydratedAccount.state,
          pincode: serverProfile.pincode || hydratedAccount.pincode,
          notes: serverProfile.notes || hydratedAccount.notes,
        };
        setAccount(mergedAccount);
      } else if (
        !hydratedAccount &&
        accountToken &&
        serverProfile?.sessionId &&
        serverProfile.fullName &&
        serverProfile.phone
      ) {
        const restoredAccount = persistCustomerAccountFromOtp(
          storage,
          accountToken,
          {
            sessionId: serverProfile.sessionId,
            fullName: serverProfile.fullName,
            phone: serverProfile.phone,
            email: serverProfile.email,
            addressLine1: serverProfile.addressLine1,
            addressLine2: serverProfile.addressLine2,
            city: serverProfile.city,
            state: serverProfile.state,
            pincode: serverProfile.pincode,
            notes: serverProfile.notes,
          },
        );
        setAccount(restoredAccount);
      } else if (!hydratedAccount && serverProfile?.sessionId && serverProfile.fullName && serverProfile.phone) {
        setAccount(persistCustomerAccountFromCheckout(storage, serverProfile.sessionId, {
          fullName: serverProfile.fullName, phone: serverProfile.phone, email: serverProfile.email || "",
          addressLine1: serverProfile.addressLine1 || "", addressLine2: serverProfile.addressLine2 || "",
          city: serverProfile.city || "", state: serverProfile.state || "", pincode: serverProfile.pincode || "", notes: serverProfile.notes || "",
        }));
      }
      const nextOrders = data.orders ?? [];
      setOrders(nextOrders);
      setSelectedOrder((current) =>
        current
          ? nextOrders.find((order) => order.id === current.id) ?? current
          : current,
      );
    } catch (loadError) {
      if (!silent) {
        setError(loadError instanceof Error ? loadError.message : "Unable to load account.");
      }
    } finally {
      if (!silent) setIsLoading(false);
    }
  }, []);

  useEffect(() => {
    void loadAccount();
  }, [loadAccount]);

  useEffect(() => {
    const refreshWhenVisible = () => {
      if (document.visibilityState === "visible") void loadAccount(true);
    };
    window.addEventListener("focus", refreshWhenVisible);
    document.addEventListener("visibilitychange", refreshWhenVisible);
    return () => {
      window.removeEventListener("focus", refreshWhenVisible);
      document.removeEventListener("visibilitychange", refreshWhenVisible);
    };
  }, [loadAccount]);

  useEffect(() => {
    if (resendSeconds <= 0) return;

    const timer = window.setInterval(() => {
      setResendSeconds((seconds) => Math.max(0, seconds - 1));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [resendSeconds]);

  const handleSignOut = () => {
    if (typeof window !== "undefined") {
      clearStoredCustomerAccount(window.localStorage);
    }
    setAccount(null);
    setOrders([]);
  };

  const handleRequestOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    setLoginError(null);
    setLoginStatus(null);
    setIsRequestingOtp(true);

    try {
      const response = await fetch("/api/account/otp/request", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ identifier: loginIdentifier }),
      });
      const data = (await response.json()) as OtpRequestResponse;

      if (!response.ok || !data.ok || !data.requestId) {
        throw new Error(data.error || "Unable to send login code.");
      }

      setOtpRequest(data);
      setOtpCode("");
      setResendSeconds(OTP_RESEND_SECONDS);
      const destinationType = data.deliveryChannel === "sms" ? "mobile" : "email";
      setLoginStatus(`Code sent to ${data.deliveryHint || `your saved ${destinationType}`}.`);
    } catch (requestError) {
      setLoginError(requestError instanceof Error ? requestError.message : "Unable to send login code.");
    } finally {
      setIsRequestingOtp(false);
    }
  };

  const verifyOtp = useCallback(async (code: string) => {
    if (!otpRequest?.requestId || isVerifyingOtp) return;

    setLoginError(null);
    setIsVerifyingOtp(true);

    try {
      const response = await fetch("/api/account/otp/verify", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          requestId: otpRequest.requestId,
          code,
        }),
      });
      const data = (await response.json()) as OtpVerifyResponse;

      if (!response.ok || !data.ok || !data.accountToken || !data.profile) {
        throw new Error(data.error || "Unable to verify login code.");
      }

      const nextAccount = persistCustomerAccountFromOtp(
        window.localStorage,
        data.accountToken,
        data.profile,
      );
      setAccount(nextAccount);
      setLoginStatus("Account opened.");
      setOtpRequest(null);
      setOtpCode("");
      await loadAccount();
    } catch (verifyError) {
      setLoginError(verifyError instanceof Error ? verifyError.message : "Unable to verify login code.");
      setOtpCode("");
      setOtpShakeKey((key) => key + 1);
    } finally {
      setIsVerifyingOtp(false);
    }
  }, [isVerifyingOtp, loadAccount, otpRequest?.requestId]);

  useEffect(() => {
    if (!otpRequest?.requestId || otpCode.length !== 4 || isVerifyingOtp) return;

    const timer = window.setTimeout(() => {
      void verifyOtp(otpCode);
    }, 220);

    return () => window.clearTimeout(timer);
  }, [isVerifyingOtp, otpCode, otpRequest?.requestId, verifyOtp]);

  const handleVerifyOtp = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    await verifyOtp(otpCode);
  };

  if (!account && !isLoading) {
    return (
      <section className="px-4 pb-16 pt-28 sm:px-6 md:pt-32">
        <div className="mx-auto max-w-3xl overflow-hidden rounded-[2rem] border border-zinc-200 bg-white p-7 text-center shadow-[0_24px_80px_rgba(15,23,42,0.08)] sm:p-10">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-zinc-950 text-white">
            <UserRound className="h-6 w-6" />
          </div>
          {error && <div role="alert" className="mt-5 rounded-xl bg-rose-50 p-4 text-sm text-rose-700">
            <p>{error}</p>
            <button type="button" className="mt-2 font-semibold underline underline-offset-4" onClick={() => void loadAccount()}>Try again</button>
          </div>}
          <p className="mt-6 text-[11px] font-semibold uppercase tracking-[0.28em] text-zinc-500">
            Account not started
          </p>
          <h1 className="mt-3 font-serif text-4xl font-light tracking-wide">
            Checkout once to create your HUME account
          </h1>
          <p className="mx-auto mt-4 max-w-xl text-sm leading-6 text-zinc-600">
            Add your name and mobile number at checkout and this device will stay logged in for faster checkout, order history, and tracking updates.
          </p>

          <div className="mx-auto mt-7 max-w-xl rounded-[1.5rem] border border-zinc-200 bg-zinc-50/80 p-4 text-left">
            <div className="flex items-start gap-3">
              <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-white text-zinc-950 shadow-sm">
                <KeyRound className="h-4 w-4" />
              </div>
              <div>
                <p className="text-sm font-semibold text-zinc-950">Already checked out?</p>
                <p className="mt-1 text-xs leading-5 text-zinc-500">
                  Enter the email or mobile number used at checkout. We will send a 4 digit code to that saved contact.
                </p>
              </div>
            </div>

            <form onSubmit={handleRequestOtp} className="mt-4 flex flex-col gap-3 sm:flex-row">
              <input
                value={loginIdentifier}
                onChange={(event) => setLoginIdentifier(event.target.value)}
                placeholder="Email or mobile number"
                inputMode="email"
                autoComplete="email tel"
                className="min-h-12 flex-1 rounded-full border border-zinc-200 bg-white px-4 text-sm outline-none transition focus:border-zinc-950"
              />
              <Button
                type="submit"
                disabled={isRequestingOtp || resendSeconds > 0 || !loginIdentifier.trim()}
                className="h-12 rounded-full bg-zinc-950 px-6 text-white hover:bg-zinc-800"
              >
                {loginIdentifier.replace(/\D/g, "").length >= 10 && !loginIdentifier.includes("@") ? (
                  <Smartphone className="h-4 w-4" />
                ) : (
                  <Mail className="h-4 w-4" />
                )}
                {isRequestingOtp
                  ? "Sending..."
                  : resendSeconds > 0
                    ? `Resend in ${resendSeconds}s`
                    : otpRequest?.requestId
                      ? "Resend code"
                      : "Send code"}
              </Button>
            </form>

            {otpRequest?.requestId ? (
              <form onSubmit={handleVerifyOtp} className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center">
                <InputOTP
                  maxLength={4}
                  value={otpCode}
                  onChange={(value) => setOtpCode(value.replace(/\D/g, "").slice(0, 4))}
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  containerClassName="flex-1 justify-center gap-3 sm:justify-start"
                  className="w-full"
                >
                  <InputOTPGroup key={otpShakeKey} className={cn("gap-3", loginError ? "hume-otp-shake" : "")}>
                    {[0, 1, 2, 3].map((index) => (
                      <InputOTPSlot
                        key={index}
                        index={index}
                        className="h-14 w-14 rounded-xl border border-zinc-200 bg-white text-2xl font-medium text-zinc-950 shadow-[0_8px_24px_rgba(15,23,42,0.08)] ring-0 ring-offset-0 first:rounded-xl first:border last:rounded-xl data-[active=true]:border-zinc-950 data-[active=true]:ring-0"
                      />
                    ))}
                  </InputOTPGroup>
                </InputOTP>
                <Button
                  type="submit"
                  disabled={isVerifyingOtp || otpCode.length !== 4}
                  className="h-12 rounded-full bg-emerald-600 px-6 text-white hover:bg-emerald-700"
                >
                  {isVerifyingOtp ? "Opening..." : "Open account"}
                </Button>
              </form>
            ) : null}

            {loginStatus ? (
              <p className="mt-3 text-xs font-medium text-emerald-700">{loginStatus}</p>
            ) : null}
            {loginError ? (
              <p className="mt-3 text-xs font-medium text-rose-600">{loginError}</p>
            ) : null}
          </div>

          <div className="mt-7 flex flex-col gap-3 sm:flex-row sm:justify-center">
            <Button asChild className="h-12 rounded-full bg-zinc-950 px-6 text-white hover:bg-zinc-800">
              <Link href="/shop" onClick={() => showNavigationLoadingToast()}>
                <ShoppingBag className="h-4 w-4" />
                Shop perfumes
              </Link>
            </Button>
            <Button asChild variant="outline" className="h-12 rounded-full px-6">
              <Link href="/track-order" onClick={() => showNavigationLoadingToast()}>
                <PackageSearch className="h-4 w-4" />
                Track with ID
              </Link>
            </Button>
          </div>
        </div>
      </section>
    );
  }

  return (
    <section className="relative overflow-hidden px-4 pb-20 pt-28 sm:px-6 md:pt-32">
      <div className="pointer-events-none absolute left-[-8rem] top-24 h-72 w-72 rounded-full bg-[#d6b77a]/15 blur-3xl" />
      <div className="pointer-events-none absolute right-[-7rem] top-[28rem] h-80 w-80 rounded-full bg-[#8d5a45]/10 blur-3xl" />
      <div className="relative mx-auto max-w-6xl">
        <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[310px_minmax(0,1fr)]">
        <AccountRewards refreshKey={account?.accountLoginToken||account?.sessionId} onVerify={()=>{setLoginIdentifier(account?.email||account?.phone||'');handleSignOut();}}/>
        <div className="relative mb-6 overflow-hidden rounded-[2rem] border border-white/10 bg-[radial-gradient(circle_at_85%_10%,rgba(207,171,103,.2),transparent_34%),linear-gradient(135deg,#241813,#130f0d)] p-6 text-white shadow-[0_30px_90px_rgba(46,30,22,.2)] sm:p-8">
          <div className="absolute -right-10 -top-14 h-40 w-40 rounded-full border border-white/[0.06]" />
          <div className="absolute -right-2 -top-6 h-24 w-24 rounded-full border border-[#d7b979]/15" />
          <div className="relative flex flex-col justify-between gap-6 sm:flex-row sm:items-end">
          <div>
            <h1 className="font-serif text-4xl font-light tracking-wide sm:text-5xl">
              Welcome, {account?.fullName?.split(" ")[0] || "Customer"}
            </h1>
            <div className="mt-5 flex flex-wrap gap-2">
              <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs text-white/70"><strong className="text-white">{orders.length}</strong> orders</span>
              <span className="rounded-full border border-white/10 bg-white/[0.06] px-3 py-1.5 text-xs text-white/70"><strong className="text-white">{activeOrders}</strong> active</span>
              <span className="rounded-full border border-[#d8bd87]/20 bg-[#d8bd87]/10 px-3 py-1.5 text-xs text-[#ead8b5]">{formatINR(totalOrderValue)} order value</span>
            </div>
            <div className="mt-5 grid max-w-3xl gap-2 sm:grid-cols-2">
              <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.045] p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[#ddc594]"><Smartphone className="h-3.5 w-3.5" /></span>
                <div className="min-w-0"><p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-white/30">Contact</p><p className="mt-1 truncate text-xs text-white/72">{displayPhoneNumber(account?.phone) || "Not added"}</p></div>
              </div>
              <div className="flex min-w-0 items-center gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.045] p-3">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[#ddc594]"><Mail className="h-3.5 w-3.5" /></span>
                <div className="min-w-0"><p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-white/30">Email</p><p className="mt-1 truncate text-xs text-white/72">{account?.email || "Not added yet"}</p></div>
              </div>
              <div className="flex min-w-0 items-start gap-3 rounded-2xl border border-white/[0.08] bg-white/[0.045] p-3 sm:col-span-2">
                <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-white/[0.07] text-[#ddc594]"><MapPin className="h-3.5 w-3.5" /></span>
                <div className="min-w-0"><p className="text-[8px] font-semibold uppercase tracking-[0.18em] text-white/30">Delivery address</p><p className="mt-1 text-xs leading-5 text-white/68">{profileAddress}</p></div>
              </div>
            </div>
          </div>
          <Button
            asChild
            variant="outline"
            className="h-10 rounded-full border-white/15 bg-white/[0.07] px-4 text-white hover:bg-white hover:text-[#1d1512]"
          >
            <Link href="/track-order" onClick={() => showNavigationLoadingToast()}>
              <PackageSearch className="h-4 w-4" />
              Track Order
            </Link>
          </Button>
          </div>
        </div>

        </div>

        {error ? (
          <div className="mb-5 rounded-2xl border border-rose-200 bg-rose-50 px-4 py-3 text-sm text-rose-700">
            <p role="alert">{error}</p>
            <button type="button" onClick={() => void loadAccount()} disabled={isLoading} className="mt-2 font-semibold underline underline-offset-4 disabled:opacity-50">Try again</button>
          </div>
        ) : null}

          <div className="space-y-5">
            <PendingCheckoutCard draftsOnly />
            <div className="flex items-center justify-between gap-3 px-1">
              <div>
                <p className="text-[9px] font-semibold uppercase tracking-[0.24em] text-[#a08772]">Your collection</p>
                <h2 className="mt-1 font-serif text-2xl text-[#271a15]">Orders</h2>
              </div>
              <span className="rounded-full border border-[#e7ddd2] bg-[#f7f1ea] px-3 py-1.5 text-xs font-medium text-[#756154]">
                {orders.length} total
              </span>
            </div>

            {isLoading ? (
              <SiteLoading compact title="Opening your account" description="Bringing your orders and account details together." />
            ) : error ? (
              <p className="py-6 text-center text-sm text-stone-500">Your orders could not be refreshed. Please try again.</p>
            ) : orders.length === 0 ? (
              <div className="flex min-h-[260px] flex-col items-center justify-center rounded-2xl border border-dashed border-zinc-200 bg-zinc-50 px-6 text-center">
                <ShoppingBag className="h-9 w-9 text-zinc-300" />
                <p className="mt-4 text-sm font-semibold text-zinc-900">No orders on this device yet</p>
                <p className="mt-2 max-w-sm text-xs leading-5 text-zinc-500">
                  Once you place an order, it will be visible here with status, total, items, and tracking.
                </p>
              </div>
            ) : (
              <div className="space-y-4 sm:space-y-5">
                {orders.map((order) => (
                  <article
                    key={order.id}
                    className="relative overflow-hidden rounded-[1.5rem] border border-[#e3d9ce] bg-white p-3.5 sm:p-5 shadow-[0_14px_42px_rgba(71,47,35,.05)] transition-all duration-300 hover:border-[#d8caa7]/60"
                  >
                    <div className="absolute inset-x-0 top-0 h-1 bg-[#eee5da]">
                      <div
                        className="h-full rounded-r-full bg-[linear-gradient(90deg,#8a6045,#d6b878,#8a6045)] transition-all duration-700"
                        style={{ width: `${orderProgress(order)}%` }}
                      />
                    </div>

                    <div className="flex flex-col gap-3">
                      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                        <div className="min-w-0">
                          <p className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-[0.18em] text-[#9a8779]">
                            <Clock3 className="h-3 w-3 text-[#a08772]" />
                            {formatDate(order.createdAt)}
                          </p>
                          <p className="mt-4 text-[9px] font-semibold uppercase tracking-[0.2em] text-[#a08f82]">Order reference</p>
                          <h3 className="mt-1 break-all font-serif text-xl leading-relaxed text-[#231711] sm:text-2xl">
                            {order.orderNumber}
                          </h3>
                        </div>
                        <span className={cn("inline-flex w-fit shrink-0 items-center gap-2 rounded-full border px-3 py-1.5 text-[9px] font-semibold uppercase tracking-[0.08em]", statusClass(order.status))}>
                          <span className="h-1.5 w-1.5 rounded-full bg-current" aria-hidden="true" />
                          {titleStatus(order.status)}
                        </span>
                      </div>

                      <div className="flex flex-wrap items-center justify-between gap-3 border-t border-[#f4ede5] pt-3">
                        <div className="flex flex-col">
                          {!["payment_pending", "payment_failed", "payment_authorized"].includes(order.status) && (
                            <span className="text-xs text-[#806f64]">
                              {order.paymentMethod || (order.checkoutChannel === "razorpay" ? "Razorpay online payment" : "WhatsApp order")}
                            </span>
                          )}
                          <div className="flex items-baseline gap-2">
                            <span className="text-[10px] font-semibold uppercase tracking-[0.14em] text-[#a08f82]">Total</span>
                            <span className="font-serif text-xl font-semibold text-[#241813] sm:text-2xl">
                              {order.grandTotal !== null ? formatINR(order.grandTotal) : "Saved"}
                            </span>
                          </div>
                        </div>

                        <Button
                          type="button"
                          variant="outline"
                          onClick={() => setSelectedOrder(order)}
                          className="h-9.5 rounded-full border-[#ded3c7] bg-[#faf6f0] px-4 text-xs font-medium text-[#3a2921] shadow-2xs transition-all hover:bg-[#231711] hover:text-white"
                        >
                          <ReceiptText className="h-3.5 w-3.5" />
                          Details
                          <ChevronRight className="h-3.5 w-3.5" />
                        </Button>
                      </div>
                    </div>

                    <div className="relative mt-5 rounded-2xl bg-[#f6f5f1] px-2 py-5 sm:px-4">
                      <div className="absolute left-[12.5%] right-[12.5%] top-[38px] h-px overflow-hidden rounded-full bg-[#deddd5]">
                        <div
                          className="hume-order-progress-flow h-full rounded-full bg-[linear-gradient(90deg,#8a6045,#d6b878,#9d6b49)]"
                          style={{ width: `${Math.min(100, (orderStage(order) / 3) * 100)}%` }}
                        />
                      </div>
                      <div className="relative grid grid-cols-4 gap-1">
                        {["Payment", "Confirmed", "Shipped", "Delivered"].map((step, index) => {
                          const stage = orderStage(order);
                          const complete = stage === 4 || index < stage;
                          const current = stage < 4 && index === stage;
                          return (
                            <div key={step} className="text-center">
                              <span className={cn(
                                "relative mx-auto flex h-9 w-9 items-center justify-center rounded-full border text-[11px] font-semibold transition-all duration-500",
                                complete && "border-[#183e30] bg-[#183e30] text-white",
                                current && "border-[#183e30] bg-[#183e30] text-white shadow-[0_0_0_4px_rgba(24,62,48,0.08)]",
                                !complete && !current && "border-[#ded3c7] bg-white text-[#aa9b8f]",
                              )}>
                                {complete ? <Check className="h-4 w-4" /> : index + 1}
                              </span>
                              <p className={cn(
                                "mt-3 text-[9px] font-medium transition-colors sm:text-[11px]",
                                complete || current ? "text-[#183e30]" : "text-[#96948b]",
                              )}>{step}</p>
                            </div>
                          );
                        })}
                      </div>
                    </div>

                    <div className="mt-4 space-y-2.5">
                      {order.cartSnapshot.slice(0, 4).map((item) => (
                        <div key={`${order.id}-${item.id}`} className="flex items-center justify-between gap-3 rounded-2xl border border-[#eeeae4] bg-white p-3 sm:p-4">
                          <div className="flex min-w-0 items-center gap-3">
                            <span className="relative flex h-16 w-16 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#f6f5f1]">
                              <Image src={item.image || "/images/logo.png"} alt={item.name} fill sizes="64px" className="object-cover" unoptimized />
                            </span>
                            <div className="min-w-0">
                              <p className="break-words text-sm font-semibold leading-5 text-[#271a15]">{item.name}</p>
                              <p className="text-[11px] text-[#8c796c]">
                                Qty {item.quantity}
                                {!item.isGift && item.size ? ` - ${item.size}` : ""}
                              </p>
                              {item.sampleSelections?.length ? (
                                <p className="mt-1 line-clamp-1 text-[11px] font-medium text-emerald-700">
                                  Samples: {item.sampleSelections.map((s) => s.name).join(", ")}
                                </p>
                              ) : null}
                            </div>
                          </div>
                          <span className={cn("shrink-0 text-xs font-semibold sm:text-sm", item.isGift ? "text-emerald-600" : "text-[#271a15]")}>
                            {item.isGift ? "FREE" : formatINR(item.price * item.quantity)}
                          </span>
                        </div>
                      ))}
                      {order.cartSnapshot.length > 4 ? (
                        <p className="px-2 pt-1 text-xs text-[#8c796c]">
                          +{order.cartSnapshot.length - 4} more item{order.cartSnapshot.length - 4 === 1 ? "" : "s"}
                        </p>
                      ) : null}
                    </div>

                    {["payment_pending", "payment_failed", "payment_authorized"].includes(order.status) ? (
                      <div className="relative mt-5 overflow-hidden rounded-[24px] bg-[#102e25] p-5 text-white shadow-[0_16px_35px_-18px_rgba(16,46,37,0.55)] sm:p-7">
                        <div aria-hidden="true" className="pointer-events-none absolute -right-20 -top-32 h-80 w-80 rounded-full border-[40px] border-[#b79b65]/10" />
                        <div className="relative mb-6 flex flex-wrap items-end justify-between gap-4">
                          <div>
                            <p className="text-[10px] font-semibold uppercase tracking-[0.22em] text-[#c9b17e]">One step from your next scent</p>
                            <h3 className="mt-2 font-serif text-3xl leading-tight sm:text-4xl">Make it yours.</h3>
                            <p className="mt-2 text-sm text-white/60">Your order is saved. Continue securely below.</p>
                          </div>
                          <div className="text-left sm:text-right"><p className="text-[10px] uppercase tracking-[0.16em] text-white/50">Order total</p><p className="mt-1 font-serif text-3xl text-[#f1dfb5]">{order.grandTotal !== null ? formatINR(order.grandTotal) : "—"}</p></div>
                        </div>
                        <div className="relative grid gap-3 sm:grid-cols-2">
                          {order.grandTotal !== null && order.grandTotal <= 1500 && !/Prepaid.*Cash on Delivery/i.test(order.paymentMethod || "") && order.status !== "payment_authorized" && <button type="button" onClick={() => resumeOrderPayment(order, "partial_cod")} disabled={resumingOrder !== null} className="group flex w-full flex-col items-start rounded-[18px] border border-[#dfc89e] bg-[#f8efdf] p-3.5 text-left text-[#30271e] transition hover:bg-[#fff7e8] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e5c68e] disabled:cursor-wait disabled:opacity-60">
                            <span className="flex w-full items-center justify-between"><WalletCards className="h-4 w-4 text-[#927044]" aria-hidden="true" /><span className="rounded-full border border-[#b49a6d]/30 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider">80% on delivery</span></span>
                            <span className="mt-2 text-sm font-semibold">20% advance + COD</span>
                            <span className="mt-1 text-xs text-[#806d54]">{order.grandTotal !== null ? formatINR(Math.max(1, Math.round((order.grandTotal + 50) * 0.2))) + " due now · includes ₹50 COD charge" : "Pay 20% now · ₹50 COD charge"}</span>
                            <span className="mt-3 flex w-full items-center justify-between text-[11px] font-semibold">{resumingOrder === order.id ? "Opening checkout…" : "Choose advance COD"}<ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                          </button>}
                          <button type="button" onClick={() => resumeOrderPayment(order, order.secureCheckout && /Prepaid.*Cash on Delivery/i.test(order.paymentMethod || "") ? "partial_cod" : "full")} disabled={resumingOrder !== null} className="group flex w-full flex-col items-start rounded-[18px] border border-white/20 bg-white/[0.07] p-3.5 text-left text-white transition hover:border-white/35 hover:bg-white/[0.12] focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#e5c68e] disabled:cursor-wait disabled:opacity-60">
                            <span className="flex w-full items-center justify-between"><CreditCard className="h-4 w-4 text-[#dec794]" aria-hidden="true" /><span className="rounded-full border border-white/15 px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider text-white/65">Razorpay</span></span>
                            <span className="mt-2 text-sm font-semibold">{order.status === "payment_authorized" ? "Check payment status" : /Prepaid.*Cash on Delivery/i.test(order.paymentMethod || "") ? "Pay 20% advance" : "Pay online"}</span>
                            <span className="mt-1 text-xs text-white/55">UPI, cards & netbanking</span>
                            <span className="mt-3 flex w-full items-center justify-between text-[11px] font-semibold">{resumingOrder === order.id ? "Opening checkout…" : "Continue securely"}<ChevronRight className="h-4 w-4 transition-transform group-hover:translate-x-1" aria-hidden="true" /></span>
                          </button>
                        </div>
                        {paymentResumeError?.orderId === order.id ? <p role="alert" className="relative mt-3 rounded-xl border border-amber-200 bg-amber-50 px-4 py-3 text-sm leading-6 text-amber-900">{paymentResumeError.message}</p> : null}
                      </div>
                    ) : null}

                    {!["payment_pending", "payment_failed", "payment_authorized", "whatsapp_initiated"].includes(order.status) ? (
                      <div className="mt-4 rounded-2xl border border-[#e7ddd2] bg-[linear-gradient(135deg,#fffdf9,#f7f2eb)] p-4">
                        {order.trackingNumber ? (
                          <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
                            <div className="flex items-start gap-3">
                              <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-emerald-700">
                                <Truck className="h-4 w-4" />
                              </span>
                              <div>
                                <p className="text-sm font-semibold text-[#231711]">
                                  {order.fulfillmentCarrier || "Shipment"} / {order.trackingNumber}
                                </p>
                                <p className="mt-0.5 text-xs text-[#806f64]">
                                  {order.trackingStatus ? titleStatus(order.trackingStatus) : "Tracking link is ready"}
                                </p>
                              </div>
                            </div>
                            <Button asChild className="h-9.5 rounded-full bg-[#241813] px-5 text-xs text-white hover:bg-[#3a2921]">
                              <Link
                                href={buildPublicTrackingPath(order.trackingNumber) || order.trackingUrl || "/track-order"}
                                onClick={() => showNavigationLoadingToast()}
                              >
                                <PackageSearch className="h-3.5 w-3.5" />
                                Track
                              </Link>
                            </Button>
                          </div>
                        ) : (
                          <div className="flex items-start gap-3 text-sm text-[#806f64]">
                            <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-[#e5dbcf] bg-white text-[#a78469]">
                              <MapPin className="h-4 w-4" />
                            </span>
                            <div>
                              <p className="font-medium text-[#32231c]">Preparing your delivery</p>
                              <p className="mt-0.5 text-xs leading-5 text-[#8b796d]">
                                Once your parcel is dispatched, the tracking ID and link will appear here automatically.
                              </p>
                            </div>
                          </div>
                        )}
                      </div>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
        </div>

        <Sheet
          open={Boolean(selectedOrder)}
          onOpenChange={(open) => {
            if (!open) setSelectedOrder(null);
          }}
        >
          <SheetContent className="w-full overflow-y-auto border-[#ded4c8] bg-[#f8f3ec] p-0 text-[#251a15] sm:max-w-2xl">
            {selectedOrder ? (
              <div className="space-y-5 p-5 sm:p-7">
                <SheetHeader className="text-left">
                  <SheetTitle className="font-serif text-3xl font-light text-[#251a15]">
                    {selectedOrder.orderNumber}
                  </SheetTitle>
                  <SheetDescription>
                    Placed {formatDate(selectedOrder.createdAt)} / {titleStatus(selectedOrder.status)}
                  </SheetDescription>
                </SheetHeader>

                <div className="grid gap-3 sm:grid-cols-3">
                  <div className="rounded-2xl border border-[#e3d9ce] bg-[#fffdf9] p-4 shadow-sm">
                    <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                      <WalletCards className="h-3.5 w-3.5" />
                      Payment
                    </p>
                    <p className="mt-2 text-sm font-semibold text-zinc-950">
                      {["payment_pending", "payment_failed", "payment_authorized"].includes(selectedOrder.status)
                        ? "Awaiting payment confirmation"
                        : selectedOrder.paymentMethod || (selectedOrder.checkoutChannel === "razorpay" ? "Razorpay" : "WhatsApp")}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#e3d9ce] bg-[#fffdf9] p-4 shadow-sm">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                      Total
                    </p>
                    <p className="mt-2 text-lg font-semibold text-zinc-950">
                      {selectedOrder.grandTotal !== null ? formatINR(selectedOrder.grandTotal) : "Saved"}
                    </p>
                  </div>
                  <div className="rounded-2xl border border-[#e3d9ce] bg-[#fffdf9] p-4 shadow-sm">
                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-zinc-400">
                      Coupon
                    </p>
                    <p className="mt-2 text-sm font-semibold text-zinc-950">
                      {selectedOrder.appliedCouponCode || "None"}
                    </p>
                  </div>
                </div>

                <div className="rounded-3xl border border-[#e3d9ce] bg-[#fffdf9] p-4 shadow-sm">
                  <h3 className="text-sm font-semibold text-zinc-950">Items</h3>
                  <div className="mt-4 divide-y divide-zinc-100">
                    {selectedOrder.cartSnapshot.map((item) => (
                      <div key={`${selectedOrder.id}-${item.id}`} className="flex items-start justify-between gap-4 py-3 first:pt-0 last:pb-0">
                        <div className="flex min-w-0 gap-3">
                          <span className="relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-[#e7ddd2] bg-white"><Image src={item.image || "/images/logo.png"} alt={item.name} fill sizes="48px" className="object-cover" unoptimized /></span>
                          <div className="min-w-0">
                          <p className="font-medium text-zinc-950">{item.name}</p>
                          <p className="mt-1 text-xs text-zinc-500">
                            Qty {item.quantity}
                            {!item.isGift && item.size ? ` / ${item.size}` : ""}
                            {item.inspiration ? ` / Inspired by ${item.inspiration}` : ""}
                          </p>
                          {item.sampleSelections?.length ? (
                            <div className="mt-2 flex flex-wrap gap-1.5">
                              {item.sampleSelections.map((selection) => (
                                <span key={selection.id} className="rounded-full bg-emerald-50 px-2 py-1 text-xs text-emerald-700">
                                  {selection.name}
                                </span>
                              ))}
                            </div>
                          ) : null}
                          </div>
                        </div>
                        <p className={cn("shrink-0 text-sm font-semibold", item.isGift ? "text-emerald-600" : "text-zinc-950")}>
                          {item.isGift ? "FREE" : formatINR(item.price * item.quantity)}
                        </p>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="rounded-3xl border border-[#cddfce] bg-[#eff7ef] p-4 text-emerald-950 shadow-sm">
                  <p className="flex items-center gap-2 text-[10px] font-semibold uppercase tracking-[0.18em] text-emerald-700/70">
                    <MapPin className="h-4 w-4" />
                    Delivery details
                  </p>
                  <p className="mt-3 font-semibold">{account?.fullName || "Customer"}</p>
                  <p className="mt-1 text-sm">{displayPhoneNumber(account?.phone) || "Phone not available"}</p>
                  {account?.email ? <p className="mt-1 text-sm">{account.email}</p> : null}
                  <p className="mt-3 text-sm leading-6">{profileAddress}</p>
                </div>

                <div className="rounded-3xl border border-[#e3d9ce] bg-[#fffdf9] p-4 shadow-sm">
                  <h3 className="text-sm font-semibold text-zinc-950">Shipment</h3>
                  {selectedOrder.trackingNumber ? (
                    <div className="mt-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
                      <div>
                        <p className="font-semibold">{selectedOrder.fulfillmentCarrier || "Shipment"}</p>
                        <p className="mt-1 text-sm text-zinc-500">{selectedOrder.trackingNumber}</p>
                        <p className="mt-1 text-xs text-zinc-400">
                          {selectedOrder.trackingLastCheckedAt
                            ? `Last checked ${formatDate(selectedOrder.trackingLastCheckedAt)}`
                            : "Tracking is ready"}
                        </p>
                      </div>
                      <Button asChild className="rounded-full bg-zinc-950 text-white hover:bg-zinc-800">
                        <Link href={buildPublicTrackingPath(selectedOrder.trackingNumber) || selectedOrder.trackingUrl || "/track-order"}>
                          <PackageSearch className="h-4 w-4" />
                          Track order
                        </Link>
                      </Button>
                    </div>
                  ) : (
                    <p className="mt-2 text-sm leading-6 text-zinc-500">
                      Tracking will appear here after dispatch.
                    </p>
                  )}
                </div>

                <div className="flex flex-col gap-2 sm:flex-row">
                  <Button asChild className="h-11 flex-1 rounded-full bg-[#25D366] text-white hover:bg-[#20bd5a]">
                    <a href="https://wa.me/919559024822" target="_blank" rel="noreferrer">
                      <MessageCircle className="h-4 w-4" />
                      Ask HUME support
                    </a>
                  </Button>
                </div>
              </div>
            ) : null}
          </SheetContent>
        </Sheet>
      </div>
    </section>
  );
}
