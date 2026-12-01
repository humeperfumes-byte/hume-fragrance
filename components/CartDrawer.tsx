"use client";

import {growthHeaders} from "@/lib/growth/client";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import CheckoutOfferStatus from "@/components/CheckoutOfferStatus";
import { motion, AnimatePresence } from "framer-motion";
import {
  X,
  Minus,
  Plus,
  Gift,
  ChevronDown,
  Sparkles,
} from "lucide-react";
import Image from "next/image";
import { usePathname, useRouter } from "next/navigation";
import { useCart } from "@/context/CartContext";
import { toast } from "@/hooks/use-toast";
import ImageWithFallback from "@/components/ImageWithFallback";
import { formatINR } from "@/lib/currency";
import { withCloudinaryTransforms } from "@/lib/cloudinary";
import { stripRegionPrefix } from "@/lib/region-routing";
import { showNavigationLoadingToast } from "@/lib/navigation-loading";
import { useSiteControls } from "@/hooks/use-site-controls";
import { useCartMagicCheckout, type CartCheckoutInput } from "@/hooks/use-cart-magic-checkout";
import { prepareOverlayNavigation } from "@/hooks/use-overlay-history";
import {
  calculateCouponDiscount,
  calculateWelcomeBackDiscount,
  formatRewardTimeRemaining,
  getEffectiveWelcomeBackCode,
  getEffectiveWelcomeBackLabel,
  getEffectiveWelcomeBackPercent,
  getBuyGetEligibleItemCount,
  isCouponEligible as isCartCouponEligible,
  parseBuyGetConfig,
  trackWelcomeBackVisit,
  type WelcomeBackReward,
} from "@/lib/cart-discounts";
import {
  DISCOVERY_SET_IMAGES,
  DISCOVERY_SET_PATH,
  DISCOVERY_SET_PRICE,
  DISCOVERY_SET_SAMPLE_COUNT,
  isDiscoverySetCartItem,
} from "@/lib/discovery-set";
import { coupons as fallbackCoupons } from "@/data/coupons";

interface Coupon {
  id: string;
  code: string;
  title: string;
  description: string;
  type: string;
  value: number;
  minSubtotal: number;
  active: boolean;
  displayInCart?: boolean;
  welcomeBackMode?: string;
}

function pluralizeItem(count: number) {
  return `${count} item${count === 1 ? "" : "s"}`;
}

function getCouponOfferSummary(coupon: Coupon) {
  const buyGet = parseBuyGetConfig(coupon);
  if (buyGet) {
    return `Buy ${buyGet.buy} and get ${buyGet.get} free on eligible perfumes.`;
  }
  if (coupon.type === "percent") {
    return `${coupon.value}% off on qualifying carts.`;
  }
  if (coupon.type === "fixed") {
    return `Flat ${formatINR(coupon.value)} off on qualifying carts.`;
  }
  return coupon.description?.trim() || coupon.code;
}

function getCouponDetailContent(
  coupon: Coupon,
  {
    subtotal,
    paidItemCount,
    isEligible,
  }: {
    subtotal: number;
    paidItemCount: number;
    isEligible: boolean;
  },
) {
  const buyGet = parseBuyGetConfig(coupon);
  const amountShort = Math.max(0, coupon.minSubtotal - subtotal);
  const requiredUnits = buyGet ? buyGet.buy + buyGet.get : 0;
  const remainingItems = buyGet ? Math.max(0, requiredUnits - paidItemCount) : 0;

  if (isEligible) {
    return {
      statusLabel: "Ready now",
      headline: buyGet
        ? `This cart now qualifies for ${buyGet.buy} paid and ${buyGet.get} free.`
        : `This cart is ready for ${coupon.code}.`,
      body: buyGet
        ? `Apply this code now and the lowest-priced eligible ${pluralizeItem(buyGet.get)} in the cart will turn free.`
        : `Apply this code now to update your total instantly.`,
      note:
        coupon.minSubtotal > 0
          ? `Minimum cart value for this offer: ${formatINR(coupon.minSubtotal)}.`
          : null,
    };
  }

  if (buyGet && remainingItems > 0 && amountShort > 0) {
    return {
      statusLabel: "How to unlock",
      headline: `Add ${pluralizeItem(remainingItems)} and ${formatINR(amountShort)} more to avail this offer.`,
      body: `That will round up to ${buyGet.buy} items paid and ${buyGet.get} item${buyGet.get === 1 ? "" : "s"} free.`,
      note: `The lowest-priced eligible ${pluralizeItem(buyGet.get)} becomes free once the full offer condition is met.`,
    };
  }

  if (buyGet && remainingItems > 0) {
    return {
      statusLabel: "How to unlock",
      headline: `Add ${pluralizeItem(remainingItems)} more to avail this offer.`,
      body: `That will round up to ${buyGet.buy} items paid and ${buyGet.get} item${buyGet.get === 1 ? "" : "s"} free.`,
      note: `The lowest-priced eligible ${pluralizeItem(buyGet.get)} becomes free once the full offer condition is met.`,
    };
  }

  return {
    statusLabel: "How to unlock",
    headline: `Add ${formatINR(amountShort)} more to avail this offer.`,
    body:
      coupon.minSubtotal > 0
        ? `This coupon starts working once your cart reaches ${formatINR(coupon.minSubtotal)}.`
        : `This coupon is not ready on the current cart yet.`,
    note:
      buyGet && requiredUnits > 0
        ? `This offer also needs ${pluralizeItem(requiredUnits)} in the cart to complete the buy ${buyGet.buy} get ${buyGet.get} free rule.`
        : null,
  };
}

const REWARD_CONFETTI = [
  { left: "4%", top: "-8%", delay: 0, x: -18, color: "#16a34a" },
  { left: "10%", top: "-12%", delay: 0.1, x: 22, color: "#0f766e" },
  { left: "16%", top: "-6%", delay: 0.22, x: -12, color: "#facc15" },
  { left: "23%", top: "-10%", delay: 0.04, x: 28, color: "#22c55e" },
  { left: "31%", top: "-14%", delay: 0.16, x: -24, color: "#15803d" },
  { left: "38%", top: "-7%", delay: 0.28, x: 16, color: "#bef264" },
  { left: "46%", top: "-11%", delay: 0.08, x: -28, color: "#059669" },
  { left: "54%", top: "-5%", delay: 0.2, x: 18, color: "#fde68a" },
  { left: "62%", top: "-13%", delay: 0.12, x: -16, color: "#84cc16" },
  { left: "69%", top: "-8%", delay: 0.3, x: 28, color: "#14b8a6" },
  { left: "77%", top: "-15%", delay: 0.18, x: -20, color: "#d9f99d" },
  { left: "84%", top: "-6%", delay: 0.02, x: 14, color: "#10b981" },
  { left: "92%", top: "-10%", delay: 0.24, x: -26, color: "#fef3c7" },
  { left: "97%", top: "-12%", delay: 0.06, x: 18, color: "#65a30d" },
];

const URGENT_REWARD_CONFETTI = [
  { left: "4%", top: "-8%", delay: 0, x: -18, color: "#ef4444" },
  { left: "10%", top: "-12%", delay: 0.1, x: 22, color: "#991b1b" },
  { left: "16%", top: "-6%", delay: 0.22, x: -12, color: "#f97316" },
  { left: "23%", top: "-10%", delay: 0.04, x: 28, color: "#dc2626" },
  { left: "31%", top: "-14%", delay: 0.16, x: -24, color: "#7f1d1d" },
  { left: "38%", top: "-7%", delay: 0.28, x: 16, color: "#fecaca" },
  { left: "46%", top: "-11%", delay: 0.08, x: -28, color: "#f43f5e" },
  { left: "54%", top: "-5%", delay: 0.2, x: 18, color: "#fed7aa" },
  { left: "62%", top: "-13%", delay: 0.12, x: -16, color: "#b91c1c" },
  { left: "69%", top: "-8%", delay: 0.3, x: 28, color: "#fb7185" },
  { left: "77%", top: "-15%", delay: 0.18, x: -20, color: "#fee2e2" },
  { left: "84%", top: "-6%", delay: 0.02, x: 14, color: "#f59e0b" },
  { left: "92%", top: "-10%", delay: 0.24, x: -26, color: "#fca5a5" },
  { left: "97%", top: "-12%", delay: 0.06, x: 18, color: "#7f1d1d" },
];

const CartDrawer = () => {
  const router = useRouter();
  const pathname = usePathname();
  const {
    items,
    growthQuote,growthQuotePending,growthQuoteError,
    hydrated,
    appliedCouponCode,
    setAppliedCouponCode,
    removeItem,
    updateQuantity,
    totalItems,
    totalPrice,
    isCartOpen,
    setIsCartOpen,
    clearCart,
  } = useCart();
  const settings = useSiteControls();
  const magicCheckout = useCartMagicCheckout();

  const freeDeliveryThreshold = settings.freeDeliveryThreshold;
  const deliveryChargeBelowThreshold = settings.shippingChargeBelowThreshold;
  const firstGiftThreshold = settings.giftOneThreshold;
  const secondGiftThreshold = settings.giftTwoThreshold;

  const [visibleCoupons, setVisibleCoupons] = useState<Coupon[]>(() =>
    fallbackCoupons.filter((c) => c.displayInCart && c.active),
  );
  const [allCoupons, setAllCoupons] = useState<Coupon[]>(
    () => fallbackCoupons,
  );
  const [couponsLoaded, setCouponsLoaded] = useState(false);
  const [couponInput, setCouponInput] = useState("");
  const [expandedCouponCode, setExpandedCouponCode] = useState<string | null>(
    null,
  );
  const [isSummaryOpen, setIsSummaryOpen] = useState(false);
  const [welcomeBackReward, setWelcomeBackReward] =
    useState<WelcomeBackReward | null>(null);
  const [rewardUnlockOpen, setRewardUnlockOpen] = useState(false);
  const [rewardNow, setRewardNow] = useState(() => Date.now());
  const [priceMagicActive, setPriceMagicActive] = useState(false);
  const [priceMagicStage, setPriceMagicStage] = useState<
    "idle" | "old" | "strike" | "calculate" | "new"
  >("idle");
  const wasCartOpenRef = useRef(false);
  const wasRewardUnlockOpenRef = useRef(false);
  const { prefix: currentPrefix } = stripRegionPrefix(pathname || "/");
  const isIndiaRootStorefront = currentPrefix === "";
  const listableCoupons = isIndiaRootStorefront ? visibleCoupons : [];
  const isEmptyCart = items.length === 0;

  const subtotal = totalPrice;
  const paidItemCount = getBuyGetEligibleItemCount(items);
  const appliedCoupon = useMemo(
    () =>
      allCoupons.find(
        (coupon) =>
          coupon.code.toUpperCase() === (appliedCouponCode ?? "").toUpperCase(),
      ) ?? null,
    [allCoupons, appliedCouponCode],
  );

  const regularShippingFee =
    subtotal > 0 && subtotal < freeDeliveryThreshold
      ? deliveryChargeBelowThreshold
      : 0;

  const couponResult = useMemo(
    () => calculateCouponDiscount(appliedCoupon, items, subtotal),
    [appliedCoupon, items, subtotal],
  );

  const normalizedCouponDiscount = growthQuote?.couponDiscount ?? Math.min(subtotal, couponResult.discount);

  const isWelcomeRewardBlocked = useMemo(() => {
    return items.length > 0 && items.every((item) => item.isGift || isDiscoverySetCartItem(item));
  }, [items]);

  const activeWelcomeReward = !isWelcomeRewardBlocked ? welcomeBackReward : null;

  const welcomeBackDiscount = growthQuote?.welcomeDiscount ?? calculateWelcomeBackDiscount(
    activeWelcomeReward,
    subtotal,
    normalizedCouponDiscount,
    appliedCoupon,
  );
  const effectiveWelcomeBackPercent = getEffectiveWelcomeBackPercent(
    activeWelcomeReward,
    appliedCoupon,
    subtotal,
  );
  const welcomeBackLabel = getEffectiveWelcomeBackLabel(
    activeWelcomeReward,
    appliedCoupon,
    subtotal,
  );
  const effectiveWelcomeBackCode = getEffectiveWelcomeBackCode(
    activeWelcomeReward,
    appliedCoupon,
    subtotal,
  );
  const hasWelcomeBackBenefit = effectiveWelcomeBackPercent > 0 && (!growthQuote || growthQuote.welcomeDiscount > 0);
  const shippingFee = growthQuote?.shippingFee ?? (hasWelcomeBackBenefit ? 0 : regularShippingFee);
  const shippingSavings = Math.max(0, regularShippingFee - shippingFee);
  const grandTotal = growthQuote?.grandTotal ?? (
    Math.max(0, subtotal - normalizedCouponDiscount - welcomeBackDiscount) +
    shippingFee);
  const totalSavings =
    normalizedCouponDiscount + welcomeBackDiscount + shippingSavings + (growthQuote?.coins||0)+(growthQuote?.referralDiscount||0);
  const pricingBreakdown = useMemo(
    () => ({
      subtotal,
      regularShippingFee,
      shippingFee,
      couponCode: appliedCouponCode,
      couponLabel: appliedCoupon?.description || appliedCoupon?.code || null,
      couponDiscount: normalizedCouponDiscount,
      welcomeBackCode: hasWelcomeBackBenefit ? effectiveWelcomeBackCode : null,
      welcomeBackLabel,
      welcomeBackPercent: effectiveWelcomeBackPercent,
      welcomeBackDiscount,
      shippingSavings,
      grandTotal,
      totalSavings,
      appliedOfferCodes: [appliedCouponCode, hasWelcomeBackBenefit ? effectiveWelcomeBackCode : null]
        .filter(Boolean)
        .join(" + ") || null,
    }),
    [
      appliedCoupon?.code,
      appliedCoupon?.description,
      appliedCouponCode,
      effectiveWelcomeBackCode,
      effectiveWelcomeBackPercent,
      grandTotal,
      hasWelcomeBackBenefit,
      normalizedCouponDiscount,
      regularShippingFee,
      shippingFee,
      shippingSavings,
      subtotal,
      totalSavings,
      welcomeBackDiscount,
      welcomeBackLabel,
    ],
  );
  const appliedPercentOff =
    appliedCoupon &&
    appliedCoupon.type === "percent" &&
    normalizedCouponDiscount > 0
      ? Math.max(0, appliedCoupon.value)
      : 0;
  const stackedPercentOff =
    appliedPercentOff + effectiveWelcomeBackPercent;
  const rewardTimeRemaining = welcomeBackReward && hasWelcomeBackBenefit
    ? Math.max(0, welcomeBackReward.expiresAt - rewardNow)
    : 0;
  const rewardTease =
    effectiveWelcomeBackPercent === 10
      ? "Still deciding? Bigger secret unlocked ;)"
      : "2nd visit? Secret reward unlocked ;)";
  const isUrgentReward = effectiveWelcomeBackPercent === 10;

  const amountToFirstGift = Math.max(0, firstGiftThreshold - subtotal);
  const amountToSecondGift = Math.max(0, secondGiftThreshold - subtotal);
  const giftProgress = Math.min(100, (subtotal / secondGiftThreshold) * 100);

  const progressMessage =
    subtotal < firstGiftThreshold ? (
      <>
        Add <span className="font-semibold text-[#0f3a2b]">{formatINR(amountToFirstGift)}</span> more for <span className="font-semibold text-[#0f3a2b]">Gift 1</span>
      </>
    ) : subtotal < secondGiftThreshold ? (
      <>
        Add <span className="font-semibold text-[#0f3a2b]">{formatINR(amountToSecondGift)}</span> more for <span className="font-semibold text-[#0f3a2b]">Gift 2</span>
      </>
    ) : (
      <>
        <span className="font-semibold text-[#0f3a2b]">Gift 1</span> and <span className="font-semibold text-[#0f3a2b]">Gift 2</span> unlocked
      </>
    );

  const isCouponEligible = useCallback(
    (coupon: Coupon) => isCartCouponEligible(coupon, items, subtotal),
    [items, subtotal],
  );

  useEffect(() => {
    const handleCouponRequest = (event: Event) => {
      const code = (event as CustomEvent<{ code?: string }>).detail?.code
        ?.trim()
        .toUpperCase();
      if (!code) return;
      setAppliedCouponCode(code);
      setCouponInput(code);
      setExpandedCouponCode(null);
    };

    window.addEventListener("hume:apply-coupon", handleCouponRequest);
    return () => window.removeEventListener("hume:apply-coupon", handleCouponRequest);
  }, [setAppliedCouponCode]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    if (!settings.welcomeBackEnabled) {
      queueMicrotask(() => setWelcomeBackReward(null));
      return;
    }
    const applyLegacyVisit = () => {
    const result = trackWelcomeBackVisit(window.localStorage);
    queueMicrotask(() => setWelcomeBackReward(result.reward));
    if (result.reward) {
      window.dispatchEvent(new CustomEvent("hume:welcome-back-reward-sync"));
    }

    if (result.justUnlocked && result.reward) {
      window.dispatchEvent(
        new CustomEvent("hume:tracking", {
          detail: {
            eventType: "coupon_auto_applied",
            payload: {
              couponCode: result.reward.code,
              rewardLabel: result.reward.label,
              rewardPercent: result.reward.percent,
              trigger: "welcome_back_visit",
              visitCount: result.visitCount,
              expiresAt: result.reward.expiresAt,
            },
          },
        }),
      );
    }
    };
    let active = true;
    void fetch("/api/visit-reward", { method: "POST", signal: AbortSignal.timeout(15000) }).then(async response => {
      if (!response.ok) throw new Error("Rewards unavailable");
      const state = await response.json();
      if (!active) return;
      if (!state.enabled) { applyLegacyVisit(); return; }
      if (state.reward) window.localStorage.setItem("hume_welcome_back_reward_v1", JSON.stringify(state.reward));
      else window.localStorage.removeItem("hume_welcome_back_reward_v1");
      setWelcomeBackReward(state.reward || null);
      window.dispatchEvent(new CustomEvent("hume:welcome-back-reward-sync"));
    }).catch(() => { if (active) setWelcomeBackReward(null); });
    return () => { active = false; };
  }, [settings.welcomeBackEnabled]);

  useEffect(() => {
    if (!welcomeBackReward) return;
    const interval = window.setInterval(() => {
      const now = Date.now();
      setRewardNow(now);
      if (welcomeBackReward.expiresAt <= now) {
        setWelcomeBackReward(null);
        try { window.localStorage.removeItem("hume_welcome_back_reward_v1"); } catch { /* The quote still rechecks expiry. */ }
        window.dispatchEvent(new CustomEvent("hume:welcome-back-reward-sync"));
      }
    }, 1000);
    return () => window.clearInterval(interval);
  }, [welcomeBackReward]);

  useEffect(() => {
    let active = true;
    setCouponsLoaded(false);
    const loadCoupons = async () => {
      const [visibleResult, allResult] = await Promise.allSettled([
        fetch("/api/coupons"),
        fetch("/api/coupons"+(appliedCouponCode?"?code="+encodeURIComponent(appliedCouponCode):""),{headers:growthHeaders()}),
      ]);

      if (!active) return;

      if (visibleResult.status === "fulfilled" && visibleResult.value.ok) {
        const visibleData = (await visibleResult.value.json()) as Coupon[];
        setVisibleCoupons(Array.isArray(visibleData) ? visibleData : []);
      }

      if (allResult.status === "fulfilled" && allResult.value.ok) {
        const allData = (await allResult.value.json()) as Coupon[];
        setAllCoupons(previous => [...previous.filter(c => c.code !== appliedCouponCode), ...(Array.isArray(allData) ? allData : [])]);
        setCouponsLoaded(true);
      }
    };
    loadCoupons();
    return () => {
      active = false;
    };
  }, [appliedCouponCode]);

  useEffect(() => {
    if (!isCartOpen || items.length === 0) return;
    router.prefetch("/checkout");
  }, [isCartOpen, items.length, router]);

  useEffect(() => {
    if (!isCartOpen || items.length === 0 || typeof window === "undefined") return;

    window.dispatchEvent(
      new CustomEvent("hume:tracking", {
        detail: {
          eventType: "cart_open",
          payload: {
            itemCount: totalItems,
            subtotal,
            grandTotal,
            appliedCouponCode,
            couponDiscount: normalizedCouponDiscount,
            welcomeBackLabel,
            welcomeBackDiscount,
            shippingSavings,
            pricingBreakdown,
            products: items.map((item) => ({
              id: item.id,
              name: item.name,
              quantity: item.quantity,
              price: item.price,
              size: item.size,
              isGift: item.isGift,
            })),
          },
        },
      }),
    );
  }, [
    appliedCouponCode,
    grandTotal,
    isCartOpen,
    items,
    normalizedCouponDiscount,
    pricingBreakdown,
    shippingSavings,
    subtotal,
    totalItems,
    welcomeBackDiscount,
    welcomeBackLabel,
  ]);

  useEffect(() => {
    if (!appliedCoupon || normalizedCouponDiscount <= 0 || typeof window === "undefined") return;

    window.dispatchEvent(
      new CustomEvent("hume:tracking", {
        detail: {
          eventType: "coupon_auto_applied",
          payload: {
            couponCode: appliedCoupon.code,
            rewardLabel: appliedCoupon.description,
            trigger: "manual_coupon_apply",
            pricingBreakdown,
          },
        },
      }),
    );
  }, [appliedCoupon, normalizedCouponDiscount, pricingBreakdown]);

  useEffect(() => {
    if (!isCartOpen || typeof window === "undefined") return;

    const scrollY = window.scrollY;
    const previousBodyStyles = {
      overflow: document.body.style.overflow,
      position: document.body.style.position,
      top: document.body.style.top,
      width: document.body.style.width,
    };
    const previousHtmlOverscroll =
      document.documentElement.style.overscrollBehavior;

    document.documentElement.style.overscrollBehavior = "none";
    document.body.style.overflow = "hidden";
    document.body.style.position = "fixed";
    document.body.style.top = `-${scrollY}px`;
    document.body.style.width = "100%";

    return () => {
      document.documentElement.style.overscrollBehavior =
        previousHtmlOverscroll;
      document.body.style.overflow = previousBodyStyles.overflow;
      document.body.style.position = previousBodyStyles.position;
      document.body.style.top = previousBodyStyles.top;
      document.body.style.width = previousBodyStyles.width;
      window.scrollTo(0, scrollY);
    };
  }, [isCartOpen]);

  useEffect(() => {
    if (!hydrated || !couponsLoaded || !appliedCouponCode) return;
    if (!appliedCoupon) return;
    if (
      subtotal < appliedCoupon.minSubtotal ||
      !isCouponEligible(appliedCoupon)
    ) {
      queueMicrotask(() => setAppliedCouponCode(null));
    }
  }, [
    hydrated,
    couponsLoaded,
    setAppliedCouponCode,
    appliedCoupon,
    appliedCouponCode,
    isCouponEligible,
    subtotal,
  ]);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const justOpened = isCartOpen && !wasCartOpenRef.current;
    wasCartOpenRef.current = isCartOpen;

    if (!justOpened || items.length === 0 || !welcomeBackReward) return;
    if (welcomeBackReward.expiresAt <= Date.now()) return;

    queueMicrotask(() => setRewardUnlockOpen(true));
  }, [isCartOpen, items.length, welcomeBackReward]);

  useEffect(() => {
    if (!rewardUnlockOpen) return;
    const timeout = window.setTimeout(() => setRewardUnlockOpen(false), 3200);
    return () => window.clearTimeout(timeout);
  }, [rewardUnlockOpen]);

  useEffect(() => {
    if (rewardUnlockOpen) {
      wasRewardUnlockOpenRef.current = true;
      queueMicrotask(() => setPriceMagicActive(false));
      return;
    }

    if (!wasRewardUnlockOpenRef.current) return;
    wasRewardUnlockOpenRef.current = false;
    queueMicrotask(() => { setPriceMagicActive(true); setPriceMagicStage("old"); });

    const strikeTimeout = window.setTimeout(
      () => setPriceMagicStage("strike"),
      1100,
    );
    const calculateTimeout = window.setTimeout(
      () => setPriceMagicStage("calculate"),
      2900,
    );
    const newTimeout = window.setTimeout(() => setPriceMagicStage("new"), 4050);
    const endTimeout = window.setTimeout(() => {
      setPriceMagicActive(false);
      setPriceMagicStage("idle");
    }, 5800);

    return () => {
      window.clearTimeout(strikeTimeout);
      window.clearTimeout(calculateTimeout);
      window.clearTimeout(newTimeout);
      window.clearTimeout(endTimeout);
    };
  }, [rewardUnlockOpen]);

  const handleApplyToggleCoupon = (coupon: Coupon) => {
    if (appliedCouponCode === coupon.code) {
      setAppliedCouponCode(null);
      setExpandedCouponCode(null);
      toast({
        title: "Coupon removed",
      });
      return;
    }
    if (!isCouponEligible(coupon)) {
      const buyGet = parseBuyGetConfig(coupon);
      if (buyGet && paidItemCount < buyGet.buy + buyGet.get) {
        const requiredItems = buyGet.buy + buyGet.get;
        toast({
          title: "Coupon not eligible",
          description: `Add ${requiredItems - paidItemCount} more item(s) to unlock ${coupon.code}.`,
        });
        return;
      }
      toast({
        title: "Coupon not eligible",
        description: `Add ${formatINR(coupon.minSubtotal - subtotal)} more to apply ${coupon.code}.`,
      });
      return;
    }
    setAppliedCouponCode(coupon.code);
    setExpandedCouponCode(null);
    toast({
      title: "Coupon applied",
    });
  };

  const handleApplyCouponFromInput = async () => {
    const code=couponInput.trim().toUpperCase();if(!code)return;
    try{const response=await fetch('/api/coupons?code='+encodeURIComponent(code),{headers:growthHeaders()});const data=await response.json();if(!response.ok)throw new Error(data.error||'This offer is unavailable.');const coupon=(data as Coupon[]).find(c=>c.code===code);if(!coupon)throw new Error('This code is unavailable.');setAllCoupons(previous=>[...previous.filter(c=>c.code!==code),coupon]);setAppliedCouponCode(code);setCouponInput('');setExpandedCouponCode(null);toast({title:'Offer applied'});}catch(e){toast({title:(e as Error).message,variant:'destructive'});}
  };

  const magicCheckoutInput = (): CartCheckoutInput => ({
        items: items.map(item => ({ ...item })),
        appliedCouponCode: pricingBreakdown.appliedOfferCodes || undefined,
        grandTotal,
        shippingFee,
        preview: settings.magicCheckoutPreview,
        onOpened: () => { prepareOverlayNavigation(); setIsCartOpen(false); },
        onClosed: () => setIsCartOpen(true),
        onConfirmed: (path, clearBag = true) => { if (clearBag) clearCart(); showNavigationLoadingToast(); router.push(path); },
        onStandardCheckout: path => { showNavigationLoadingToast("Opening checkout"); window.location.assign(path); },
  });

  const handleContinueCheckout = () => {
    if (magicCheckout.busy || isEmptyCart || growthQuotePending || growthQuoteError) return;
    if (settings.magicCheckoutEnabled && settings.razorpayEnabled && isIndiaRootStorefront && !growthQuote?.coins) {
      if (!growthQuote) return;
      prepareOverlayNavigation();
      setIsCartOpen(false);
      void magicCheckout.start(magicCheckoutInput());
      return;
    }
    prepareOverlayNavigation();
    setIsCartOpen(false);
    showNavigationLoadingToast("Opening checkout");
    if (typeof window !== "undefined") {
      // Preserve any verified-payment recovery when continuing a saved order.
      // The checkout page decides whether another payment is safe.
      window.location.href = "/checkout";
    } else {
      router.push("/checkout");
    }
  };

  const renderSidebarCartLayout = () => (
    <>
      <header className="shrink-0 border-b border-black/10 px-5 py-4">
        <div className="flex items-start justify-between gap-4">
          <div>
            <h2 className="font-serif text-[1.7rem] leading-none tracking-tight">
              Cart
            </h2>
            <div className="mt-2 flex">
              <span className="inline-flex items-center rounded-full bg-emerald-50 px-2.5 py-0.5 text-[9px] font-bold uppercase tracking-[0.14em] text-emerald-800 border border-emerald-700/35">
                + Free Perfume Samples
              </span>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setIsCartOpen(false)}
            className="mt-0.5 flex h-8 w-8 items-center justify-center bg-black/5 text-black/60 transition hover:bg-black/10 hover:text-black"
            aria-label="Close cart"
          >
            <X className="h-4.5 w-4.5" />
          </button>
        </div>
      </header>

      <div
        className="min-h-0 flex-1 touch-pan-y overflow-y-auto overscroll-contain px-5 py-4 scrollbar-none"
        onWheel={(event) => event.stopPropagation()}
        onTouchMove={(event) => event.stopPropagation()}
      >
        <>
            {activeWelcomeReward && welcomeBackLabel && rewardTimeRemaining > 0 ? (
              <section
                className={`mb-4 overflow-hidden border text-white shadow-[0_14px_34px_rgba(21,17,12,0.16)] ${
                  isUrgentReward
                    ? "border-[#ef4444]/45 bg-[#1b0708]"
                    : "border-[#d6c7aa] bg-[#15110c]"
                }`}
              >
                <div className="flex items-start justify-between gap-4 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-white">
                      Extra {effectiveWelcomeBackPercent}% off + free delivery
                    </p>
                    <p className="mt-1.5 w-full text-xs leading-snug text-white/65">
                      <span className="mr-1.5 text-[13px] text-white opacity-100">
                        🤫
                      </span>
                      <span>{rewardTease}</span>
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    <p
                      className={`text-[9px] font-semibold uppercase tracking-[0.16em] ${
                        isUrgentReward ? "text-red-100/55" : "text-amber-100/50"
                      }`}
                    >
                      Ends in
                    </p>
                    <p
                      className={`mt-1 font-mono text-sm font-semibold tabular-nums ${
                        isUrgentReward ? "text-red-100" : "text-amber-100"
                      }`}
                    >
                      {formatRewardTimeRemaining(rewardTimeRemaining)}
                    </p>
                  </div>
                </div>
                <motion.div
                  className={
                    isUrgentReward ? "h-1 bg-red-400" : "h-1 bg-amber-200"
                  }
                  initial={false}
                  animate={{
                    width: `${Math.max(0, Math.min(100, (rewardTimeRemaining / (24 * 60 * 60 * 1000)) * 100))}%`,
                  }}
                  transition={{ duration: 0.4, ease: "easeOut" }}
                />
              </section>
            ) : null}

            <section className="rounded-[4px] border border-black/10 bg-[#f4f0f5] p-3 shadow-sm">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-normal text-black/80">
                  {progressMessage}
                </p>
                <Gift className="h-4 w-4 shrink-0 text-emerald-700" />
              </div>
              <div className="mt-3 h-2 overflow-hidden bg-black/10">
                <motion.div
                  initial={{ width: 0 }}
                  animate={{ width: `${giftProgress}%` }}
                  transition={{ duration: 0.35, ease: "easeOut" }}
                  className="h-full bg-[#0f3a2b]"
                />
              </div>
              <div className="mt-2 flex justify-between text-[11px] font-semibold text-black/35">
                <span>{formatINR(0)}</span>
                <span>{formatINR(firstGiftThreshold)}</span>
                <span>{formatINR(secondGiftThreshold)} goal</span>
              </div>
            </section>

            <section className="mt-5 divide-y divide-black/10 border-y border-black/10">
              {isEmptyCart ? (
                <div className="py-8 text-center">
                  <p className="text-sm font-semibold uppercase tracking-[0.12em] text-black/45">
                    0 items in cart
                  </p>
                  <p className="mx-auto mt-2 max-w-[18rem] text-sm leading-relaxed text-black/50">
                    Add a fragrance and your cart items will appear here while offers, gifts, and totals stay visible below.
                  </p>
                </div>
              ) : (
                <AnimatePresence initial={false}>
                  {items.map((item) => {
                  const freeUnitsFromCoupon =
                    couponResult.freeUnitByItemId.get(item.id) ?? 0;
                  const paidUnits = Math.max(
                    0,
                    item.quantity - freeUnitsFromCoupon,
                  );
                  const lineTotal = paidUnits * item.price;
                  const isLineFullyFree =
                    item.isGift || (freeUnitsFromCoupon > 0 && paidUnits === 0);
                  const lineDiscount =
                    !item.isGift && stackedPercentOff > 0
                      ? (lineTotal * stackedPercentOff) / 100
                      : 0;
                  const discountedLineTotal = Math.max(
                    0,
                    lineTotal - lineDiscount,
                  );

                    return (
                      <motion.article
                        key={item.id}
                        layout
                        initial={{ opacity: 0, y: 12 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, y: -12 }}
                        className="grid grid-cols-[82px_minmax(0,1fr)_auto] gap-3 py-4"
                      >
                      <div className="relative h-20 w-20 overflow-hidden bg-[#eee9e3]">
                        <ImageWithFallback
                          src={withCloudinaryTransforms(
                            item.image || "/images/logo.png",
                            { width: 180 },
                          )}
                          fallbackSrc="/images/logo.png"
                          alt={item.name}
                          fill
                          sizes="82px"
                          className="object-cover"
                          loading="lazy"
                        />
                      </div>

                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold leading-tight">
                          {item.name}
                        </p>
                        <p
                          className={`${item.isGift ? "hidden " : ""}mt-1 line-clamp-2 text-xs leading-snug text-black/50`}
                        >
                          {item.inspiration} {item.size ? `• ${item.size}` : ""}
                        </p>
                        {item.sampleSelections?.length ? (
                          <p className="mt-1 line-clamp-2 text-[11px] leading-snug text-emerald-700">
                            Samples: {item.sampleSelections.map((selection) => selection.name).join(", ")}
                          </p>
                        ) : null}

                        {item.isGift ? (
                          <div className="mt-3 flex items-center gap-2">
                            <span className="bg-[#0f3a2b] px-2 py-1 text-[9px] font-semibold uppercase tracking-[0.11em] text-white">
                              Unlocked
                            </span>
                            <span className="text-xs text-black/45">
                              Qty {item.quantity}
                            </span>
                          </div>
                        ) : (
                          <div className="mt-3 inline-flex h-8 items-center border border-black/10 bg-white">
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity - 1)
                              }
                              className="flex h-8 w-8 items-center justify-center transition hover:bg-black/5"
                              aria-label={`Decrease ${item.name}`}
                            >
                              <Minus className="h-3.5 w-3.5" />
                            </button>
                            <span className="flex h-8 w-8 items-center justify-center border-x border-black/10 text-xs">
                              {item.quantity}
                            </span>
                            <button
                              type="button"
                              onClick={() =>
                                updateQuantity(item.id, item.quantity + 1)
                              }
                              className="flex h-8 w-8 items-center justify-center transition hover:bg-black/5"
                              aria-label={`Increase ${item.name}`}
                            >
                              <Plus className="h-3.5 w-3.5" />
                            </button>
                          </div>
                        )}
                      </div>

                      <div className="flex min-w-[58px] flex-col items-end justify-between">
                        <button
                          type="button"
                          onClick={() => removeItem(item.id)}
                          className="text-black/35 transition hover:text-red-600"
                          aria-label={`Remove ${item.name}`}
                        >
                          <X className="h-4 w-4" />
                        </button>
                        <div className="text-right">
                          {isLineFullyFree ? (
                            <p className="text-sm font-semibold text-[#0f3a2b]">
                              Free
                            </p>
                          ) : lineDiscount > 0 ? (
                            priceMagicActive ? (
                              <motion.div
                                key={`magic-${item.id}-${discountedLineTotal}-${priceMagicStage}`}
                                initial={{ opacity: 0, scale: 0.94, y: 4 }}
                                animate={{ opacity: 1, scale: 1, y: 0 }}
                                className="relative flex min-h-12 min-w-[110px] flex-col items-end justify-center"
                              >
                                {(priceMagicStage === "old" ||
                                  priceMagicStage === "strike") && (
                                  <motion.div
                                    initial={{ opacity: 0, y: 6, scale: 0.96 }}
                                    animate={{ opacity: 1, y: 0, scale: 1 }}
                                    exit={{ opacity: 0 }}
                                    transition={{
                                      duration: 0.28,
                                      ease: "easeOut",
                                    }}
                                    className="relative flex h-9 min-w-[104px] items-center justify-center border border-black/15 bg-white px-3"
                                  >
                                    <span className="relative text-sm font-semibold text-black">
                                      {formatINR(lineTotal)}
                                      {priceMagicStage === "strike" && (
                                        <motion.span
                                          initial={{ scaleX: 0 }}
                                          animate={{ scaleX: 1 }}
                                          transition={{
                                            duration: 1.35,
                                            ease: "easeOut",
                                          }}
                                          className="absolute left-[-5px] right-[-5px] top-1/2 h-[2px] origin-left -translate-y-1/2 bg-red-500"
                                        />
                                      )}
                                    </span>
                                  </motion.div>
                                )}

                                {priceMagicStage === "calculate" && (
                                  <motion.div
                                    initial={{ opacity: 0, scale: 0.96 }}
                                    animate={{
                                      opacity: 1,
                                      scale: [0.96, 1.04, 1],
                                    }}
                                    transition={{
                                      duration: 0.42,
                                      ease: "easeOut",
                                    }}
                                    className="relative flex h-9 min-w-[104px] items-center justify-center overflow-hidden border border-[#0f3a2b] bg-[#0f3a2b] px-3 text-white"
                                  >
                                    <motion.span
                                      initial={{ x: "-120%" }}
                                      animate={{ x: "120%" }}
                                      transition={{
                                        duration: 0.9,
                                        repeat: 1,
                                        ease: "easeInOut",
                                      }}
                                      className="absolute inset-y-0 w-10 rotate-12 bg-gradient-to-r from-transparent via-white/35 to-transparent"
                                    />
                                    <span className="relative text-[10px] font-semibold uppercase tracking-[0.14em]">
                                      Repricing
                                    </span>
                                  </motion.div>
                                )}

                                {priceMagicStage === "new" && (
                                  <motion.div
                                    initial={{ opacity: 0, y: 14, scale: 0.82 }}
                                    animate={{
                                      opacity: 1,
                                      y: 0,
                                      scale: [0.82, 1.12, 1],
                                    }}
                                    transition={{
                                      duration: 0.58,
                                      ease: [0.16, 1, 0.3, 1],
                                    }}
                                    className="relative flex h-9 min-w-[104px] items-center justify-center border border-[#b8e6c8] bg-[#eaf5ed] px-3"
                                  >
                                    <motion.span
                                      initial={{ opacity: 0, scale: 0.7 }}
                                      animate={{
                                        opacity: [0, 0.28, 0],
                                        scale: [0.7, 1.35, 1.75],
                                      }}
                                      transition={{
                                        duration: 0.9,
                                        ease: "easeOut",
                                      }}
                                      className="absolute h-12 w-24 rounded-full bg-[#0f6b46]/30 blur-md"
                                    />
                                    <span className="relative text-sm font-semibold text-[#0f6b46]">
                                      {formatINR(discountedLineTotal)}
                                    </span>
                                  </motion.div>
                                )}

                                {priceMagicStage === "new" && (
                                  <motion.p
                                    initial={{ opacity: 0, y: 3 }}
                                    animate={{
                                      opacity: [0, 1, 0],
                                      y: [3, 0, -2],
                                    }}
                                    transition={{
                                      duration: 1.3,
                                      delay: 0.28,
                                      ease: "easeOut",
                                    }}
                                    className="mt-1 text-[9px] font-semibold uppercase tracking-[0.12em] text-[#0f6b46]"
                                  >
                                    Discount applied
                                  </motion.p>
                                )}
                              </motion.div>
                            ) : (
                              <div>
                                <p className="text-[11px] font-medium text-black/35 line-through">
                                  {formatINR(lineTotal)}
                                </p>
                                <p className="text-sm font-semibold">
                                  {formatINR(discountedLineTotal)}
                                </p>
                              </div>
                            )
                          ) : (
                            <p className="text-sm font-semibold">
                              {formatINR(
                                lineTotal > 0 ? lineTotal : item.price,
                              )}
                            </p>
                          )}
                          {freeUnitsFromCoupon > 0 && !item.isGift ? (
                            <p className="mt-1 text-[10px] text-[#0f6b46]">
                              {freeUnitsFromCoupon} free
                            </p>
                          ) : null}
                        </div>
                      </div>
                      </motion.article>
                    );
                  })}
                </AnimatePresence>
              )}
            </section>

            <section className="mt-5 overflow-hidden border border-[#d8d0c8] bg-[#fbf7fb] text-black shadow-[0_12px_34px_rgba(24,18,14,0.04)]">
                {appliedCoupon ? (
                  <div className="border-b border-[#e4dde2] p-4">
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4">
                      <div>
                        <p className="text-[10px] font-semibold uppercase tracking-[0.24em] text-black/45">
                          Applied code
                        </p>
                        <p className="mt-1.5 font-serif text-[1.4rem] font-semibold leading-none tracking-wide">
                          {appliedCoupon.code}
                        </p>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          setAppliedCouponCode(null);
                        }}
                        className="h-6 border-b border-black/45 text-xs font-semibold tracking-[0.12em] text-black/65 transition hover:border-black hover:text-black"
                      >
                        Remove
                      </button>
                    </div>

                    {normalizedCouponDiscount > 0 && (
                      <div className="mt-5 flex items-center justify-between gap-3">
                        <p className="text-[0.92rem] font-medium leading-none text-[#0f3a2b]">
                          You save {formatINR(normalizedCouponDiscount)}
                        </p>
                        <span className="bg-[#d7f1df] px-2.5 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-[#0f6b46]">
                          Applied
                        </span>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="grid min-h-12 grid-cols-[minmax(0,1fr)_auto] items-center gap-3 border-b border-[#e4dde2] px-4">
                    <input
                      value={couponInput}
                      onChange={(e) =>
                        setCouponInput(e.target.value.toUpperCase())
                      }
                      placeholder="Enter code"
                      className="h-10 min-w-0 bg-transparent text-sm font-semibold uppercase tracking-[0.08em] text-black outline-none placeholder:normal-case placeholder:font-normal placeholder:tracking-normal placeholder:text-black/25"
                      aria-label="Offer code"
                    />
                    <button
                      type="button"
                      onClick={handleApplyCouponFromInput}
                      disabled={!couponInput.trim()}
                      className="inline-flex h-8 min-w-[70px] items-center justify-center border border-black/75 bg-transparent px-3 text-[11px] font-semibold tracking-[0.1em] text-black transition hover:bg-black hover:text-white disabled:border-black/20 disabled:text-black/25 disabled:hover:bg-transparent disabled:hover:text-black/25"
                    >
                      Apply
                    </button>
                  </div>
                )}

                {listableCoupons.length > 0 && (
                  <div className="divide-y divide-[#e4dde2]">
                    {listableCoupons
                      .filter(
                        (coupon) =>
                          coupon.code.toUpperCase() !==
                          (appliedCouponCode ?? "").toUpperCase(),
                      )
                      .map((coupon) => {
                        const isEligible = isCouponEligible(coupon);
                        const offerText = getCouponOfferSummary(coupon);
                        const detailContent = getCouponDetailContent(coupon, {
                          subtotal,
                          paidItemCount,
                          isEligible,
                        });
                        const isExpanded = expandedCouponCode === coupon.code;

                        return (
                          <div
                            key={coupon.id}
                            className="px-4 py-3"
                          >
                            <div
                              className={`grid grid-cols-[minmax(0,1fr)_auto] items-center gap-3 ${
                                !isEligible ? "opacity-60" : ""
                              }`}
                            >
                              <div className="min-w-0">
                                <p className="text-sm font-semibold uppercase tracking-[0.02em]">
                                  {coupon.code}
                                </p>
                                <p className="mt-0.5 text-xs leading-snug text-black/55">
                                  {offerText}
                                </p>
                              </div>
                              <button
                                type="button"
                                onClick={() =>
                                  isEligible
                                    ? handleApplyToggleCoupon(coupon)
                                    : setExpandedCouponCode((current) =>
                                        current === coupon.code ? null : coupon.code,
                                      )
                                }
                                className="inline-flex h-8 min-w-[70px] items-center justify-center border border-black/75 bg-transparent px-3 text-[11px] font-semibold tracking-[0.1em] text-black transition hover:bg-black hover:text-white"
                              >
                                {isEligible ? "Apply" : isExpanded ? "Hide" : "View"}
                              </button>
                            </div>

                            {!isEligible && isExpanded ? (
                              <div className="mt-3 border border-[#ddd5cd] bg-white/75 p-3 shadow-[0_10px_24px_rgba(24,18,14,0.04)]">
                                <div className="flex items-start justify-between gap-3">
                                  <div className="min-w-0">
                                    <p className="text-[10px] font-semibold uppercase tracking-[0.18em] text-black/40">
                                      {detailContent.statusLabel}
                                    </p>
                                    <p className="mt-1 text-sm font-semibold leading-snug text-black">
                                      {detailContent.headline}
                                    </p>
                                  </div>
                                  <span className="shrink-0 bg-[#f3efe9] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.14em] text-black/55">
                                    {coupon.code}
                                  </span>
                                </div>
                                <p className="mt-2 text-xs leading-5 text-black/70">
                                  {detailContent.body}
                                </p>
                                {coupon.description?.trim() ? (
                                  <p className="mt-2 text-xs leading-5 text-black/52">
                                    Offer: {coupon.description.trim()}
                                  </p>
                                ) : null}
                                {detailContent.note ? (
                                  <p className="mt-2 text-[11px] leading-5 text-black/45">
                                    {detailContent.note}
                                  </p>
                                ) : null}
                              </div>
                            ) : null}
                          </div>
                        );
                      })}
                  </div>
                )}
              </section>

            <section className="mt-5">
              <p className="mb-3 text-[11px] font-semibold uppercase tracking-[0.16em] text-black/45">
                Complete your ritual
              </p>
              <article className="grid grid-cols-[66px_minmax(0,1fr)_42px] items-center gap-3 border border-black/10 bg-white p-3">
                <div className="relative h-16 w-16 overflow-hidden bg-[#eee9e3]">
                  <Image
                    src={DISCOVERY_SET_IMAGES[0]}
                    alt="Discovery Set"
                    fill
                    sizes="66px"
                    className="object-cover"
                  />
                </div>
                <div>
                  <p className="text-sm font-semibold">Discovery Set</p>
                  <p className="mt-1 text-xs text-black/50">
                    Build {DISCOVERY_SET_SAMPLE_COUNT} testers - {formatINR(DISCOVERY_SET_PRICE)}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    prepareOverlayNavigation();
                    setIsCartOpen(false);
                    showNavigationLoadingToast();
                    router.push(DISCOVERY_SET_PATH);
                  }}
                  className="flex h-9 w-9 items-center justify-center rounded-full border border-black/20 transition hover:bg-black hover:text-white"
                  aria-label="Build Discovery Set"
                >
                  <Plus className="h-4 w-4" />
                </button>
              </article>
            </section>
        </>
      </div>

      <footer className="shrink-0 border-t border-black/10 bg-[#fbfaf8] px-5 py-4">
          <CheckoutOfferStatus />
          <div className="text-sm">
            <button
              type="button"
              onClick={() => setIsSummaryOpen((value) => !value)}
              className="flex w-full justify-between border-b border-black/10 pb-3 text-left"
            >
              <span className="font-semibold">Estimated Total</span>
              <span className="inline-flex items-center gap-2 font-semibold">
                {totalSavings > 0 ? (
                  <span className="text-sm font-medium text-black/35 line-through">
                    {formatINR(subtotal + regularShippingFee)}
                  </span>
                ) : null}
                {formatINR(grandTotal)}
                <ChevronDown
                  className={`h-4 w-4 text-black/35 transition ${isSummaryOpen ? "rotate-180" : ""}`}
                />
              </span>
            </button>

            {isSummaryOpen && (
              <div className="space-y-2 border-b border-black/10 py-3">
                <div className="flex justify-between">
                  <span className="text-black/55">Subtotal</span>
                  <span className="font-semibold">{formatINR(subtotal)}</span>
                </div>
                {appliedCoupon && normalizedCouponDiscount > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-black/55">
                      Offer ({appliedCoupon.code})
                    </span>
                    <span className="font-semibold text-[#0f6b46]">
                      -{formatINR(normalizedCouponDiscount)}
                    </span>
                  </div>
                ) : null}
                {activeWelcomeReward && welcomeBackLabel && welcomeBackDiscount > 0 ? (
                  <div className="flex justify-between">
                    <span className="text-black/55">
                      {welcomeBackLabel}
                    </span>
                    <span className="font-semibold text-[#0f6b46]">
                      -{formatINR(welcomeBackDiscount)}
                    </span>
                  </div>
                ) : null}
                <div className="flex justify-between">
                  <span className="text-black/55">Shipping</span>
                  <span
                    className={
                      shippingFee === 0 && !isEmptyCart
                        ? "font-semibold text-[#0f6b46]"
                        : "font-semibold"
                    }
                  >
                    {isEmptyCart
                      ? formatINR(0)
                      : shippingFee === 0
                      ? `Free${shippingSavings > 0 ? ` (${formatINR(shippingSavings)} saved)` : ""}`
                      : formatINR(shippingFee)}
                  </span>
                </div>
              </div>
            )}
          </div>

          <div className="relative mt-4 overflow-hidden rounded-full p-[1.5px] shadow-[0_14px_36px_rgba(0,0,0,0.5)]">
            {/* Revolving Border Beam */}
            {!isEmptyCart && (
              <motion.div
                animate={{ rotate: 360 }}
                transition={{
                  repeat: Infinity,
                  duration: 3,
                  ease: "linear",
                }}
                className="pointer-events-none absolute -inset-[300%] origin-center bg-[conic-gradient(from_0deg,transparent_0_300deg,rgba(255,255,255,0.95)_340deg,rgba(255,255,255,1)_360deg)]"
              />
            )}

            <motion.button
              type="button"
              onClick={handleContinueCheckout}
              aria-label="Checkout"
              disabled={isEmptyCart||growthQuotePending||Boolean(growthQuoteError)||magicCheckout.busy||(settings.magicCheckoutEnabled&&!growthQuote)}
              whileHover={{ scale: isEmptyCart ? 1 : 1.015 }}
              whileTap={{ scale: isEmptyCart ? 1 : 0.98 }}
              className="group relative flex min-h-14 w-full items-center justify-center gap-3 overflow-hidden rounded-full bg-black px-4 text-base font-bold tracking-normal text-white transition-all duration-300 disabled:opacity-50"
            >
              {/* Surface Light Sweep */}
              {!isEmptyCart && (
                <motion.div
                  initial={{ x: "-120%" }}
                  animate={{ x: "220%" }}
                  transition={{
                    repeat: Infinity,
                    duration: 2.2,
                    ease: "easeInOut",
                    repeatDelay: 0.6,
                  }}
                  className="pointer-events-none absolute inset-y-0 w-32 -skew-x-12 bg-gradient-to-r from-transparent via-white/25 to-transparent"
                />
              )}

              {/* Label */}
              <span className="relative z-10 font-bold uppercase text-white">{magicCheckout.busy ? "Opening checkout…" : "Checkout"}</span>

              <span className="relative z-10 flex shrink-0 items-center gap-0" aria-hidden="true">
                {[
                  { id: "google-pay", name: "Google Pay" },
                  { id: "phonepe", name: "PhonePe" },
                  { id: "paytm", name: "Paytm" },
                ].map(app => (
                  <span key={app.id} title={app.name} className="relative flex h-7 w-7 items-center justify-center overflow-hidden rounded-full bg-white p-0">
                    <Image src={app.id === "google-pay" ? "/images/payments/google-pay-real.png" : app.id === "paytm" ? "/images/payments/paytm-real.png" : "/images/payments/phonepe.svg"} alt="" width={24} height={24} unoptimized className="h-full w-full object-contain" />
                  </span>
                ))}
              </span>
            </motion.button>
          </div>
          {magicCheckout.problem && <p role="alert" className="mt-3 text-sm text-red-700">{magicCheckout.problem}</p>}
          {magicCheckout.problem && magicCheckout.resumePath && <button type="button" onClick={() => { prepareOverlayNavigation(); setIsCartOpen(false); router.push(magicCheckout.resumePath); }} className="mt-2 text-sm font-medium underline underline-offset-4">Continue saved checkout</button>}
          {settings.magicCheckoutEnabled && !/do not pay again/i.test(magicCheckout.problem) && <button type="button" disabled={magicCheckout.busy} onClick={() => { prepareOverlayNavigation(); setIsCartOpen(false); void magicCheckout.openStandardCheckout(magicCheckoutInput()); }} className="mt-3 w-full text-center text-xs font-medium text-black/60 underline underline-offset-4">Use HUME checkout</button>}
        </footer>
    </>
  );

  const renderSpecialUnlockOverlay = () => (
    <AnimatePresence>
      {rewardUnlockOpen && activeWelcomeReward && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.75, ease: "easeOut" }}
          className={`pointer-events-none absolute inset-0 z-30 flex items-center justify-center overflow-hidden px-5 ${
            isUrgentReward ? "bg-[#170506]" : "bg-[#07140d]"
          }`}
        >
          <motion.div
            initial={{ opacity: 0, y: 80 }}
            animate={{ opacity: 0.26, y: -80 }}
            transition={{ duration: 2.4, ease: "easeOut" }}
            className={`absolute -left-24 top-8 h-[145%] w-28 rotate-[24deg] bg-gradient-to-r from-transparent blur-sm ${
              isUrgentReward ? "via-red-300" : "via-emerald-200"
            }`}
          />
          <motion.div
            initial={{ opacity: 0, y: -70 }}
            animate={{ opacity: 0.18, y: 70 }}
            transition={{ duration: 2.8, delay: 0.15, ease: "easeOut" }}
            className={`absolute -right-28 bottom-12 h-[145%] w-32 rotate-[24deg] bg-gradient-to-r from-transparent blur-sm ${
              isUrgentReward ? "via-orange-100" : "via-amber-100"
            }`}
          />

          <motion.div
            initial={{ scale: 0.86, opacity: 0, y: 28, rotateX: 12 }}
            animate={{ scale: 1, opacity: 1, y: 0, rotateX: 0 }}
            exit={{ scale: 0.98, opacity: 0, y: -10 }}
            transition={{ duration: 0.65, ease: [0.16, 1, 0.3, 1] }}
            className="relative z-10 w-full max-w-[21rem] overflow-hidden rounded-[2rem] border border-white/15 bg-white/[0.08] p-1 shadow-[0_35px_90px_rgba(0,0,0,0.45)] backdrop-blur-2xl"
          >
            <motion.div
              initial={{ x: "-120%" }}
              animate={{ x: "130%" }}
              transition={{ duration: 1.25, delay: 0.55, ease: "easeInOut" }}
              className="absolute inset-y-0 z-20 w-24 rotate-12 bg-gradient-to-r from-transparent via-white/35 to-transparent"
            />
            <div
              className={`relative overflow-hidden rounded-[1.75rem] border border-white/10 px-5 py-6 text-center ${
                isUrgentReward
                  ? "bg-[linear-gradient(145deg,rgba(31,6,7,0.97),rgba(76,12,14,0.96)_48%,rgba(18,4,5,0.98))]"
                  : "bg-[linear-gradient(145deg,rgba(8,20,13,0.96),rgba(17,33,24,0.96)_48%,rgba(5,12,9,0.98))]"
              }`}
            >
              <div
                className={`absolute inset-x-0 top-0 h-px bg-gradient-to-r from-transparent to-transparent ${
                  isUrgentReward ? "via-red-200/80" : "via-emerald-200/80"
                }`}
              />
              <div
                className={`absolute inset-x-8 bottom-0 h-px bg-gradient-to-r from-transparent to-transparent ${
                  isUrgentReward ? "via-orange-200/60" : "via-amber-200/60"
                }`}
              />

              <motion.div
                initial={{ scale: 0.4, opacity: 0, rotate: -10 }}
                animate={{ scale: 1, opacity: 1, rotate: 0 }}
                transition={{ duration: 0.5, delay: 0.12, ease: "easeOut" }}
                className={`mx-auto flex h-14 w-14 items-center justify-center rounded-2xl border border-white/20 bg-white/10 ${
                  isUrgentReward
                    ? "text-red-100 shadow-[0_18px_38px_rgba(239,68,68,0.22)]"
                    : "text-emerald-100 shadow-[0_18px_38px_rgba(16,185,129,0.18)]"
                }`}
              >
                <Sparkles className="h-7 w-7" />
              </motion.div>

              <motion.p
                initial={{ y: 10, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                transition={{ duration: 0.45, delay: 0.2 }}
                className={`mt-5 text-[11px] font-semibold uppercase ${
                  isUrgentReward ? "text-red-200" : "text-emerald-200"
                }`}
              >
                {welcomeBackLabel ?? activeWelcomeReward.label} Unlocked
              </motion.p>

              <motion.div
                initial={{ scale: 0.82, opacity: 0 }}
                animate={{ scale: 1, opacity: 1 }}
                transition={{
                  duration: 0.55,
                  delay: 0.3,
                  ease: [0.16, 1, 0.3, 1],
                }}
                className="mt-4"
              >
                <div className="flex items-end justify-center gap-1 text-white">
                  <span className="font-sans text-[6.8rem] font-semibold leading-[0.8]">
                    {effectiveWelcomeBackPercent || activeWelcomeReward.percent}
                  </span>
                  <div className="pb-2 text-left">
                    <span className="block font-sans text-4xl font-semibold leading-none">
                      %
                    </span>
                    <span
                      className={`mt-1 block rounded-full border px-2 py-1 text-[11px] font-semibold uppercase ${
                        isUrgentReward
                          ? "border-red-200/45 bg-red-100/10 text-red-100"
                          : "border-amber-200/40 bg-amber-100/10 text-amber-100"
                      }`}
                    >
                      OFF
                    </span>
                  </div>
                </div>
                <p
                  className={`mt-4 font-sans text-3xl font-semibold leading-none ${
                    isUrgentReward ? "text-red-100" : "text-emerald-100"
                  }`}
                >
                  + Free Delivery
                </p>
              </motion.div>
            </div>
          </motion.div>

          {(isUrgentReward ? URGENT_REWARD_CONFETTI : REWARD_CONFETTI).map(
            (piece, index) => (
              <motion.span
                key={`${piece.left}-${piece.delay}-${index}`}
                initial={{ y: "-10vh", x: 0, opacity: 0, rotate: 0 }}
                animate={{
                  y: "112vh",
                  x: [0, piece.x, piece.x * -0.6],
                  opacity: [0, 1, 1, 0],
                  rotate: [0, 140, 310],
                }}
                transition={{
                  duration: 2.2,
                  delay: piece.delay,
                  ease: "easeOut",
                }}
                className="absolute h-5 w-2 rounded-full shadow-sm"
                style={{
                  left: piece.left,
                  top: piece.top,
                  backgroundColor: piece.color,
                }}
              />
            ),
          )}
        </motion.div>
      )}
    </AnimatePresence>
  );

  return (
    <AnimatePresence>
      {isCartOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setIsCartOpen(false)}
            className="fixed inset-0 bg-foreground/20 backdrop-blur-sm z-50"
          />

          <motion.div
            initial={{ x: "100%" }}
            animate={{ x: 0 }}
            exit={{ x: "100%" }}
            transition={{ type: "tween", duration: 0.3 }}
            className="fixed right-0 top-0 z-50 flex h-dvh max-h-dvh min-h-0 w-full max-w-[430px] flex-col border-l border-black/10 bg-[#fbfaf8] text-[#171717] shadow-[0_24px_90px_rgba(0,0,0,0.18)]"
          >
            <fieldset disabled={magicCheckout.busy} className="contents">
              <legend className="sr-only">Your bag</legend>
              {renderSidebarCartLayout()}
              {renderSpecialUnlockOverlay()}
            </fieldset>
          </motion.div>
        </>
      )}
    </AnimatePresence>
  );
};

export default CartDrawer;
