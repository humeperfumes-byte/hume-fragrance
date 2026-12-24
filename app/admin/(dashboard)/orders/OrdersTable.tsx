"use client";
import { RepeatOrderAction } from "@/components/admin/RepeatOrderAction";
import CheckoutActivityTimeline from "@/components/admin/CheckoutActivityTimeline";
import { CustomerLinkButton } from "@/components/admin/CustomerLinkButton";


import { buildOrderSuccessMessage } from "@/lib/order-confirmation-message";
import { useCallback, useEffect, useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import { format } from "date-fns";
import Image from "next/image";
import type { Order, Product } from "@/db/schema";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import { OrderProductPicker } from "@/components/admin/OrderProductPicker";
import { DISCOVERY_SET_CART_ITEM_PREFIX, DISCOVERY_SET_IMAGES, isDiscoverySetProductId } from "@/lib/discovery-set";
import { ManualPaymentPanel } from "@/components/admin/ManualOrderCreator";
import {ExternalPaymentPanel} from '@/components/admin/ExternalPaymentPanel';
import {isExternallySettled} from '@/lib/external-order-payment';
import { MANUAL_LINK_CHANNEL, readManualPayment } from "@/lib/manual-order";
import { CheckCircle2, Clock3, Copy, ExternalLink, History, MessageCircle, Package, RefreshCw, ShoppingCart, Star, Trash2, Truck, Undo2, WalletCards } from "lucide-react";
import { buildPublicTrackingUrl } from "@/lib/tracking-url";
import { displayPhoneNumber } from "@/lib/phone";
import { toast } from "@/hooks/use-toast";
import { withCloudinaryTransforms } from "@/lib/cloudinary";

export function formatINR(amount: number | string): string {
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(Number(amount));
}

function getOrderHost(order: Order) {
  if (!order.path) return "Unknown";
  try {
    return new URL(order.path).hostname.replace(/^www\./, "");
  } catch {
    return order.path.startsWith("/") ? "Legacy / unknown" : order.path;
  }
}

type OrderCartItem = Order["cartSnapshot"][number];
type OrderEditForm = Partial<Order> & { editReason?: string };

type CustomerActivity = {
  id: string;
  type: "order" | "checkout";
  reference: string;
  status: string;
  amount: number;
  itemCount: number;
  itemNames: string[];
  path: string | null;
  occurredAt: string;
};
type OrderAudit = { id: string; changeType: string; reason: string | null; actor: string; beforeSnapshot: Record<string, unknown>; afterSnapshot: Record<string, unknown>; createdAt: string };

function toOrderMoney(value: unknown): number {
  const parsed = Number.parseFloat(String(value ?? "0"));
  return Number.isFinite(parsed) ? parsed : 0;
}

function getOrderItemQuantity(item: OrderCartItem): number {
  const quantity = Number(item.quantity ?? 0);
  return Number.isFinite(quantity) ? quantity : 0;
}

function getOrderItemLineTotal(item: OrderCartItem): number {
  return toOrderMoney(item.price) * getOrderItemQuantity(item);
}

function getOrderPriceBreakdown(order: Order) {
  const items = order.cartSnapshot || [];
  const paidItems = items.filter((item) => !item.isGift);
  const itemTotal = paidItems.reduce((sum, item) => sum + getOrderItemLineTotal(item), 0);
  const storedSubtotal = toOrderMoney(order.subtotal);
  const subtotal = storedSubtotal > 0 ? storedSubtotal : itemTotal;
  const shippingFee = toOrderMoney(order.shippingFee);
  const grandTotal = toOrderMoney(order.grandTotal);
  const discount = Math.max(0, subtotal + shippingFee - grandTotal);

  return {
    items,
    itemTotal,
    subtotal,
    shippingFee,
    grandTotal,
    discount,
  };
}

function isPartialCodOrder(order: Pick<Order, "paymentMethod">) {
  return Boolean(order.paymentMethod?.includes("Prepaid") && order.paymentMethod.includes("Cash on Delivery"));
}

function getPartialCodBreakdown(order: Order) {
  if(isExternallySettled(order))return null;
  if (!isPartialCodOrder(order)) return null;
  if (order.checkoutChannel === MANUAL_LINK_CHANNEL) {
    const payment = readManualPayment(order.whatsappMessage);
    if (payment) return { total: payment.totalMinor / 100, prepaid: payment.advanceMinor / 100, codBalance: payment.codMinor / 100, prepaidPercent: 20, codPercent: 80, advanceReceived: Math.round(Number(order.capturedPaymentAmount || 0) * 100) >= payment.advanceMinor, codCollected: false };
  }
  const total = toOrderMoney(order.grandTotal);
  const savedPercent = Number(order.paymentMethod?.match(/(\d+)%\s*Prepaid/i)?.[1] ?? 20);
  const prepaidPercent = Number.isFinite(savedPercent) ? savedPercent : 20;
  const codPercent = Math.max(0, 100 - prepaidPercent);
  const prepaid = Math.max(0, Math.round(total * (prepaidPercent / 100)));
  const codBalance = Math.max(0, total - prepaid);
  const advanceReceived = ["processing", "packed", "shipped", "delivered", "complete", "payment_authorized"].includes(order.status);
  const codCollected = ["delivered", "complete"].includes(order.status);
  return { total, prepaid, codBalance, prepaidPercent, codPercent, advanceReceived, codCollected };
}

function getPaymentTrail(message: string | null) {
  if (!message) return null;
  const marker = "Razorpay webhook:";
  const start = message.indexOf(marker);
  if (start >= 0) return message.slice(start).trim();

  const paymentMarker = "Payment details:";
  const paymentStart = message.indexOf(paymentMarker);
  return paymentStart >= 0 ? message.slice(paymentStart).trim() : null;
}

function getTrackingUrl(order: Pick<Order, "trackingNumber" | "trackingUrl">) {
  const origin = typeof window === "undefined" ? "" : window.location.origin;
  return buildPublicTrackingUrl(order.trackingNumber, origin) || order.trackingUrl || "";
}

function onlyDigits(value: string | null | undefined) {
  return value?.replace(/\D/g, "") || "";
}

function CopyableOrderValue({
  label,
  value,
  copyValue,
  onCopy,
  className = "",
}: {
  label: string;
  value: string | null | undefined;
  copyValue?: string | null;
  onCopy: (text: string, label?: string) => void;
  className?: string;
}) {
  const displayValue = value?.trim() || "N/A";
  const finalCopyValue = (copyValue ?? value ?? "").trim();
  const canCopy = Boolean(finalCopyValue && displayValue !== "N/A");

  if (!canCopy) {
    return <span className={className}>{displayValue}</span>;
  }

  return (
    <button
      type="button"
      onClick={() => onCopy(finalCopyValue, `${label} copied`)}
      className={`cursor-copy rounded-md px-1.5 py-0.5 text-right transition hover:bg-white/10 hover:text-emerald-100 focus:outline-none focus:ring-1 focus:ring-emerald-300/40 ${className}`}
      title={`Copy ${label}`}
    >
      {displayValue}
    </button>
  );
}


function getOrderRowTone(status: string) {
  switch (status) {
    case "processing":
      return "border-l-[3px] border-l-violet-300";
    case "packed":
      return "border-l-[3px] border-l-fuchsia-300";
    case "shipped":
      return "border-l-[3px] border-l-sky-300";
    case "delivered":
    case "complete":
      return "border-l-[3px] border-l-emerald-300";
    case "cancelled":
      return "border-l-[3px] border-l-rose-300";
    case "payment_pending":
    case "whatsapp_initiated":
      return "border-l-[3px] border-l-amber-300";
    case "payment_authorized":
      return "border-l-[3px] border-l-indigo-300";
    case "payment_failed":
    case "refund_failed":
    case "payment_disputed":
    case "dispute_action_required":
      return "border-l-[3px] border-l-red-300";
    case "refund_initiated":
    case "partially_refunded":
      return "border-l-[3px] border-l-cyan-300";
    case "refunded":
      return "border-l-[3px] border-l-teal-300";
    default:
      return "border-l-[3px] border-l-white/20";
  }
}

function buildTrackingMessage(order: Order) {
  const trackingUrl = getTrackingUrl(order);
  return [
    `Hi ${order.fullName || "there"}, your order tracking link is here`,
    "",
    trackingUrl ? `Track here: ${trackingUrl}` : null,
    "",
    "Thank you for choosing HUME Fragrance.",
  ]
    .filter(Boolean)
    .join("\n");
}

function getTrackingSaveNotice(emailStatus?: string) {
  switch (emailStatus) {
    case "sent": return "Tracking saved and customer email sent.";
    case "already_sent": return "Tracking saved. The customer email was already sent for this tracking ID.";
    case "pending": return "Tracking saved. The customer email is already being processed.";
    case "no_email": return "Tracking saved, but this order has no customer email address.";
    case "dry_run": return "Tracking saved. Email is in dry-run mode, so nothing was sent.";
    case "no_tracking": return "Tracking saved without an ID. No email was sent.";
    case "invalid_key": return "Tracking saved. Resend rejected the API key. Replace RESEND_API_KEY, then save tracking again.";
    case "missing_key": return "Tracking saved. Set RESEND_API_KEY, then save tracking again to send the email.";
    case "failed": return "Tracking saved, but the email failed. Save again to retry.";
    default: return "Tracking saved.";
  }
}

function buildPackedMessage(order: Order) {
  return [
    `Hi ${order.fullName || "there"},`,
    "",
    `Your HUME order #${order.orderNumber} is packed and moving to dispatch.`,
    "We will share the tracking ID as soon as the parcel is handed over.",
    "",
    "Team HUME Fragrance",
  ].join("\n");
}

function buildDeliveredMessage(order: Order) {
  return [
    `Hi ${order.fullName || "there"},`,
    "",
    `Your HUME order #${order.orderNumber} shows as delivered.`,
    "We hope the fragrance feels perfect on skin. If anything needs attention, just reply here.",
    "",
    "Team HUME Fragrance",
  ].join("\n");
}

function buildPendingPaymentFollowupMessage(order: Order) {
  const itemNames = (order.cartSnapshot || [])
    .filter((item) => !item.isGift)
    .map((item) => item.name)
    .slice(0, 3)
    .join(", ");

  return [
    `Hi ${order.fullName || "there"},`,
    "",
    `Your HUME Fragrance order #${order.orderNumber} is pending payment confirmation.`,
    itemNames ? `Items: ${itemNames}` : null,
    order.grandTotal ? `Pending Amount: ${formatINR(Number(order.grandTotal))}` : null,
    "",
    "Would you like us to re-send the payment link or help you complete it via UPI or Cash on Delivery?",
    "Reply to this message and we will assist you immediately!",
    "",
    "Team HUME Fragrance",
  ]
    .filter(Boolean)
    .join("\n");
}

export function OrdersTable({
  initialOrders,
  requestedOrder,
  productOptions = [],
  capturedAmounts = {},
  emailFailures,
}: {
  initialOrders: Order[];
  requestedOrder?: Order;
  productOptions?: Product[];
  capturedAmounts?: Record<string, number>;
  emailFailures: Record<string, string[]>;
}) {
  const router = useRouter();
  const [orderRows, setOrderRows] = useState(initialOrders);
  const [failedEmails, setFailedEmails] = useState(emailFailures);
  useEffect(() => { setFailedEmails(emailFailures); }, [emailFailures]);
  function emailWarning(order: Order) {
    const failures = failedEmails[order.id] || [];
    const labels = [
      failures.includes("order_confirmation") && "Confirmation email failed",
      failures.includes("shipping_update") && "Tracking email failed",
      !order.email?.trim() && "No customer email",
    ].filter(Boolean);
    return labels.length ? <span className="block text-xs font-semibold text-amber-300">{labels.join(" · ")}</span> : null;
  }
  useEffect(() => { setOrderRows(initialOrders); }, [initialOrders]);
  const [selectedOrder, setSelectedOrder] = useState<Order | null>(null);
  const [isUpdating, setIsUpdating] = useState(false);
  const [isSavingTracking, setIsSavingTracking] = useState(false);
  const [isSendingReview, setIsSendingReview] = useState(false);
  const [trackingSaveNotice, setTrackingSaveNotice] = useState<{ text: string; warning: boolean } | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editForm, setEditForm] = useState<OrderEditForm>({});

  const [previewImage, setPreviewImage] = useState<{ url: string; name: string } | null>(null);

  useEffect(() => {
    if (!previewImage) return;
    const closeOnEscape = (event: KeyboardEvent) => {
      if (event.key === "Escape") setPreviewImage(null);
    };
    window.addEventListener("keydown", closeOnEscape);
    return () => window.removeEventListener("keydown", closeOnEscape);
  }, [previewImage]);
  const [isSelectionMode, setIsSelectionMode] = useState(false);
  const [selectedOrderIds, setSelectedOrderIds] = useState<string[]>([]);
  const [customerActivity, setCustomerActivity] = useState<CustomerActivity[]>([]);
  const [orderAudits, setOrderAudits] = useState<OrderAudit[]>([]);
  const [isActivityLoading, setIsActivityLoading] = useState(false);
  const [activityError, setActivityError] = useState("");
  const longPressTimerRef = useRef<number | null>(null);
  const longPressTriggeredRef = useRef(false);
  const activityRequestRef = useRef(0);

  // Status badge coloring
  const getStatusBadge = (status: string) => {
    const badgeBase = "rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] shadow-none";
    switch (status) {
      case "delivered":
      case "complete":
        return <Badge className={`${badgeBase} border-emerald-400/25 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/15`}>Delivered</Badge>;
      case "shipped":
        return <Badge className={`${badgeBase} border-sky-400/25 bg-sky-400/10 text-sky-200 hover:bg-sky-400/15`}>Shipped</Badge>;
      case "processing":
        return <Badge className={`${badgeBase} border-[#c5a9ff]/25 bg-[#c5a9ff]/10 text-[#d9c8ff] hover:bg-[#c5a9ff]/15`}>Confirmed</Badge>;
      case "packed":
        return <Badge className={`${badgeBase} border-violet-400/25 bg-violet-400/10 text-violet-200 hover:bg-violet-400/15`}>Packed</Badge>;
      case "payment_pending":
        return <Badge className={`${badgeBase} border-amber-400/25 bg-amber-400/10 text-amber-200 hover:bg-amber-400/15`}>Payment Pending</Badge>;
      case "payment_authorized":
        return <Badge className={`${badgeBase} border-violet-400/25 bg-violet-400/10 text-violet-200 hover:bg-violet-400/15`}>Payment Authorized</Badge>;
      case "payment_failed":
        return <Badge className={`${badgeBase} border-rose-400/25 bg-rose-400/10 text-rose-200 hover:bg-rose-400/15`}>Payment Failed</Badge>;
      case "refund_initiated":
        return <Badge className={`${badgeBase} border-cyan-400/25 bg-cyan-400/10 text-cyan-200 hover:bg-cyan-400/15`}>Refund Started</Badge>;
      case "partially_refunded":
        return <Badge className={`${badgeBase} border-teal-400/25 bg-teal-400/10 text-teal-200 hover:bg-teal-400/15`}>Part Refund</Badge>;
      case "refunded":
        return <Badge className={`${badgeBase} border-emerald-400/25 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/15`}>Refunded</Badge>;
      case "refund_failed":
        return <Badge className={`${badgeBase} border-red-400/25 bg-red-400/10 text-red-200 hover:bg-red-400/15`}>Refund Failed</Badge>;
      case "payment_disputed":
        return <Badge className={`${badgeBase} border-orange-400/25 bg-orange-400/10 text-orange-200 hover:bg-orange-400/15`}>Disputed</Badge>;
      case "dispute_action_required":
        return <Badge className={`${badgeBase} border-red-400/25 bg-red-400/10 text-red-200 hover:bg-red-400/15`}>Action Required</Badge>;
      case "dispute_under_review":
        return <Badge className={`${badgeBase} border-yellow-400/25 bg-yellow-400/10 text-yellow-200 hover:bg-yellow-400/15`}>Under Review</Badge>;
      case "dispute_won":
        return <Badge className={`${badgeBase} border-emerald-400/25 bg-emerald-400/10 text-emerald-200 hover:bg-emerald-400/15`}>Dispute Won</Badge>;
      case "dispute_lost":
        return <Badge className={`${badgeBase} border-red-400/25 bg-red-400/10 text-red-200 hover:bg-red-400/15`}>Dispute Lost</Badge>;
      case "dispute_closed":
        return <Badge className={`${badgeBase} border-slate-400/20 bg-slate-400/10 text-slate-300 hover:bg-slate-400/15`}>Dispute Closed</Badge>;
      case "cancelled":
        return <Badge className={`${badgeBase} border-red-400/25 bg-red-400/10 text-red-200 hover:bg-red-400/15`}>Cancelled</Badge>;
      case "whatsapp_initiated":
        return <Badge className={`${badgeBase} border-amber-400/25 bg-amber-400/10 text-amber-200 hover:bg-amber-400/15`}>Pending WhatsApp</Badge>;
      default:
        return <Badge variant="secondary" className={`${badgeBase} border-white/15 bg-white/[0.06] capitalize text-white/65`}>{status.replace("_", " ")}</Badge>;
    }
  };

  const getOrderStatusBadge = (order: Order) => {
    if(isExternallySettled(order)&&['processing','payment_authorized'].includes(order.status))return <Badge className="rounded-full border border-emerald-400/25 bg-emerald-400/10 text-[9px] uppercase text-emerald-200">Confirmed · Fully paid</Badge>;
    const partialCod = getPartialCodBreakdown(order);
    if (partialCod && partialCod.advanceReceived && !partialCod.codCollected) {
      return <Badge className="rounded-full border border-emerald-400/25 bg-emerald-400/10 px-2.5 py-1 text-[9px] font-bold uppercase tracking-[0.12em] text-emerald-200 shadow-none hover:bg-emerald-400/15">{partialCod.prepaidPercent}% Paid + COD</Badge>;
    }
    return getStatusBadge(order.status);
  };

  const handleUpdateStatus = async (orderId: string, newStatus: string, reason?: string) => {
    if (!reason && !window.confirm(`Change this order to ${newStatus.replaceAll("_", " ")}?`)) return;
    setIsUpdating(true);
    try {
      const res = await fetch(`/api/admin/orders/${orderId}/status`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ status: newStatus, reason }),
      });
      if (!res.ok) throw new Error("Failed to update status");
      const data = await res.json() as { order: Order };
      setOrderRows((current) => current.map((order) => order.id === orderId ? data.order : order));
      setSelectedOrder(data.order);
      setEditForm((current) => ({ ...current, status: data.order.status }));
      await loadCustomerActivity(orderId);
      toast({ title: reason ? "Status change reverted" : "Order status updated" });
    } catch (error) {
      console.error(error);
    } finally {
      setIsUpdating(false);
    }
  };

  const handleReconcilePayment = async (orderId: string) => {
    setIsUpdating(true);
    try {
      const response = await fetch(`/api/admin/orders/${orderId}/reconcile-payment`, { method: "POST" });
      const data = await response.json() as { error?: string; order?: Order; capturedAmount?: number; syncStatus?: string; providerOrders?: number };
      if (!response.ok || !data.order) throw new Error(data.error || "Payment reconciliation failed");
      setOrderRows((current) => current.map((order) => order.id === orderId ? data.order! : order));
      setSelectedOrder(data.order);
      setEditForm((current) => ({ ...current, status: data.order!.status }));
      await loadCustomerActivity(orderId);
      toast({ title: data.capturedAmount ? `Payment verified: ${formatINR(data.capturedAmount)}` : "No captured payment found", description: `${data.providerOrders ?? 0} Razorpay attempt(s) checked · ${data.syncStatus ?? "unknown"}` });
    } catch (error) {
      toast({ title: error instanceof Error ? error.message : "Payment reconciliation failed", variant: "destructive" });
    } finally {
      setIsUpdating(false);
    }
  };

  const openWhatsApp = (order: Order) => {
    if (!order.phone) return;
    const phone = order.phone.replace(/\D/g, "");
    const waPhone = phone.length === 10 ? `91${phone}` : phone;
    const message = encodeURIComponent(buildOrderSuccessMessage(order));
    window.open(`https://wa.me/${waPhone}?text=${message}`, "_blank");
  };

  const copyText = async (text: string, label = "Copied") => {
    if (!text) return;
    await navigator.clipboard.writeText(text.trim());
    toast({ title: label });
  };

  const clearLongPressTimer = () => {
    if (longPressTimerRef.current) {
      window.clearTimeout(longPressTimerRef.current);
      longPressTimerRef.current = null;
    }
  };

  const toggleOrderSelection = (orderId: string) => {
    setSelectedOrderIds((current) =>
      current.includes(orderId)
        ? current.filter((id) => id !== orderId)
        : [...current, orderId],
    );
  };

  const beginOrderSelection = (orderId: string) => {
    longPressTriggeredRef.current = true;
    setIsSelectionMode(true);
    setSelectedOrderIds((current) => (current.includes(orderId) ? current : [...current, orderId]));
  };

  const cancelOrderSelection = () => {
    clearLongPressTimer();
    setIsSelectionMode(false);
    setSelectedOrderIds([]);
  };

  const loadCustomerActivity = useCallback(async (orderId: string) => {
    const requestId = ++activityRequestRef.current;
    setCustomerActivity([]);
    setOrderAudits([]);
    setActivityError("");
    setIsActivityLoading(true);

    try {
      const response = await fetch(`/api/admin/orders/${orderId}/activity`, { cache: "no-store" });
      if (!response.ok) throw new Error("Unable to load recent activity");
      const data = (await response.json()) as { activity?: CustomerActivity[]; audits?: OrderAudit[] };
      if (requestId === activityRequestRef.current) { setCustomerActivity(data.activity ?? []); setOrderAudits(data.audits ?? []); }
    } catch (error) {
      console.error(error);
      if (requestId === activityRequestRef.current) setActivityError("Recent activity could not be loaded.");
    } finally {
      if (requestId === activityRequestRef.current) setIsActivityLoading(false);
    }
  }, []);

  const openOrderDetails = useCallback((order: Order) => {
    setTrackingSaveNotice(null);
    setIsEditing(false);

    setSelectedOrder(order);
    setEditForm({
      ...order,
      fulfillmentCarrier: order.fulfillmentCarrier || "shiprocket",
    });
    void loadCustomerActivity(order.id);
  }, [loadCustomerActivity]);

  useEffect(() => {
    if (requestedOrder) openOrderDetails(requestedOrder);
  }, [requestedOrder, openOrderDetails]);

  const handleOrderRowClick = (order: Order) => {
    if (longPressTriggeredRef.current) {
      longPressTriggeredRef.current = false;
      return;
    }

    if (isSelectionMode) {
      toggleOrderSelection(order.id);
      return;
    }

    openOrderDetails(order);
  };

  const handleBulkRemoveOrders = async () => {
    if (!selectedOrderIds.length) return;
    const confirmed = window.confirm(
      `Remove ${selectedOrderIds.length} selected order${selectedOrderIds.length === 1 ? "" : "s"}? This deletes the order records from admin.`,
    );
    if (!confirmed) return;

    setIsUpdating(true);
    try {
      const responses = await Promise.all(
        selectedOrderIds.map((orderId) =>
          fetch(`/api/admin/orders/${orderId}`, {
            method: "DELETE",
          }),
        ),
      );
      const failed = responses.find((response) => !response.ok);
      if (failed) throw new Error("Failed to remove selected orders");

      toast({ title: "Selected orders removed" });
      window.location.reload();
    } catch (error) {
      console.error(error);
      toast({ title: "Bulk delete failed", variant: "destructive" });
    } finally {
      setIsUpdating(false);
    }
  };

  const openWhatsAppWithMessage = (order: Order, message: string) => {
    const phone = order.phone?.replace(/\D/g, "");
    const waPhone = phone && phone.length === 10 ? `91${phone}` : phone;
    const encodedMessage = encodeURIComponent(message);
    window.open(
      waPhone ? `https://wa.me/${waPhone}?text=${encodedMessage}` : `https://wa.me/?text=${encodedMessage}`,
      "_blank",
    );
  };

  const handleSaveEdit = async () => {
    if (!selectedOrder) return;
    const candidate = {
      fullName: editForm.fullName || "", phone: editForm.phone || "", alternatePhone: editForm.alternatePhone || "", email: editForm.email || "",
      addressLine1: editForm.addressLine1 || "", addressLine2: editForm.addressLine2 || "", city: editForm.city || "", state: editForm.state || "", pincode: editForm.pincode || "", notes: editForm.notes || "",
      cartSnapshot: editForm.cartSnapshot || [], appliedCouponCode: editForm.appliedCouponCode || "", shippingFee: Number(editForm.shippingFee || 0), manualAdjustment: Number(editForm.manualAdjustment || 0), adjustmentReason: editForm.adjustmentReason || "", editReason: editForm.editReason || "",
      shippingMethod: editForm.shippingMethod || "", paymentMethod: editForm.paymentMethod || "", fulfillmentCarrier: editForm.fulfillmentCarrier || "", trackingNumber: editForm.trackingNumber || "", trackingUrl: editForm.trackingUrl || "", trackingStatus: editForm.trackingStatus || "", status: editForm.status,
    };
    const payload = Object.fromEntries(Object.entries(candidate).filter(([key, value]) => {
      if (key === "editReason") return Boolean(value);
      const original = selectedOrder[key as keyof Order];
      if (key === "shippingFee" || key === "manualAdjustment") return Number(value) !== Number(original || 0);
      if (key === "cartSnapshot") return JSON.stringify(value) !== JSON.stringify(original);
      return value !== (original ?? "");
    }));
    if (!Object.keys(payload).length) { setIsEditing(false); return; }
    payload.expectedUpdatedAt = new Date(selectedOrder.updatedAt).toISOString();
    setIsUpdating(true);
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update order");
      setSelectedOrder(data.order);
      setOrderRows((current) => current.map((order) => order.id === data.order.id ? data.order : order));
      setEditForm({ ...data.order, fulfillmentCarrier: data.order.fulfillmentCarrier || "shiprocket" });
      setIsEditing(false);
      toast({ title: "Order updated", description: data.reconciliation?.capturedAmount ? `Payment difference: ${formatINR(data.reconciliation.difference)}` : undefined });
      void loadCustomerActivity(data.order.id);
    } catch (error) {
      console.error(error); toast({ title: error instanceof Error ? error.message : "Could not update order", variant: "destructive" });
    } finally {
      setIsUpdating(false);
    }
  };

  const updateEditItem = (index: number, patch: Partial<OrderCartItem>) => {
    setEditForm((current) => ({ ...current, cartSnapshot: (current.cartSnapshot || []).map((item, itemIndex) => itemIndex === index ? { ...item, ...patch } : item) }));
  };

  const removeEditItem = (index: number) => {
    setEditForm((current) => ({ ...current, cartSnapshot: (current.cartSnapshot || []).filter((_, itemIndex) => itemIndex !== index) }));
  };

  const addEditProduct = (product: Product, samples: Product[]) => {
    setEditForm((current) => {
      const items = current.cartSnapshot || [];
      const existing = isDiscoverySetProductId(product.id) ? -1 : items.findIndex(item => item.id === product.id && !item.isGift && !item.kitSelections?.length && !item.sampleSelections?.length);
      return { ...current, cartSnapshot: existing >= 0 ? items.map((item, index) => index === existing ? { ...item, quantity: Math.min(100, item.quantity + 1) } : item) : [...items, { id: isDiscoverySetProductId(product.id) ? `${DISCOVERY_SET_CART_ITEM_PREFIX}${crypto.randomUUID()}` : product.id, name: product.name, inspiration: product.inspiration, image: isDiscoverySetProductId(product.id) ? DISCOVERY_SET_IMAGES[0] : product.images?.[0], size: product.size, price: Number(product.price), quantity: 1, ...(samples.length ? { sampleSelections: samples.map(sample => ({ id: sample.id, name: sample.name, inspiration: sample.inspiration })) } : {}) }] };
    });

  };

  const handleSaveTracking = async () => {
    if (!selectedOrder || isUpdating || isSavingTracking) return;
    const trackingNumber = String(editForm.trackingNumber || "").trim().toUpperCase();
    const fulfillmentCarrier = String(editForm.fulfillmentCarrier || "shiprocket").trim();
    const trackingUrl = buildPublicTrackingUrl(trackingNumber, window.location.origin);

    const payload: Record<string, unknown> = {
      fulfillmentCarrier,
      trackingNumber,
      trackingUrl,
      sendTrackingEmail: true,
      expectedUpdatedAt: new Date(selectedOrder.updatedAt).toISOString(),
    };

    if (trackingNumber && !["shipped", "delivered"].includes(selectedOrder.status)) {
      payload.status = "shipped";
      payload.shippedAt = new Date().toISOString();
    }

    setIsUpdating(true);
    setIsSavingTracking(true);
    setTrackingSaveNotice(null);
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
        signal: AbortSignal.timeout(30000),
      });
      const data = await res.json();
      if (!res.ok || !data.order) throw new Error(data.error || "Failed to update tracking");
      setSelectedOrder(data.order);
      setOrderRows(current => current.map(order => order.id === data.order.id ? data.order : order));
      setEditForm(current => ({ ...current, ...data.order, fulfillmentCarrier: data.order.fulfillmentCarrier || "shiprocket" }));
      const notice = getTrackingSaveNotice(data.trackingEmailStatus);
      const emailStatus = data.trackingEmailStatus;
      if (["failed", "invalid_key", "missing_key", "sent", "already_sent"].includes(emailStatus)) {
        setFailedEmails(previous => {
          const kinds = (previous[selectedOrder.id] || []).filter(kind => kind !== "shipping_update");
          if (["failed", "invalid_key", "missing_key"].includes(emailStatus)) kinds.push("shipping_update");
          return { ...previous, [selectedOrder.id]: kinds };
        });
      }
      setTrackingSaveNotice({
        text: notice,
        warning: ["failed", "invalid_key", "missing_key", "no_email", "no_tracking", "dry_run"].includes(data.trackingEmailStatus),
      });
      toast({ title: "Tracking saved", description: notice, ...(["failed", "invalid_key", "missing_key"].includes(data.trackingEmailStatus) ? { variant: "destructive" as const } : {}) });
      void loadCustomerActivity(data.order.id);
    } catch (error) {
      console.error(error);
      toast({ title: "Tracking could not be confirmed", description: error instanceof Error ? error.message : "Please check the order before retrying.", variant: "destructive" });
    } finally {
      setIsUpdating(false);
      setIsSavingTracking(false);
    }
  };

  const handleSendReviewEmail = async () => {
    if (!selectedOrder || isUpdating || isSendingReview) return;
    setIsSendingReview(true);
    try {
      const whatsappTab = window.open("about:blank", "_blank");
      const response = await fetch(`/api/admin/orders/${selectedOrder.id}/review-link`);
      const data = await response.json();
      if (!response.ok || !data.reviewUrl) throw new Error(data.error || "Could not prepare review link");
      const digits = String(data.order?.phone || selectedOrder.phone || "").replace(/\D/g, "");
      const whatsappPhone = digits.length === 10 ? `91${digits}` : digits;
      const message = encodeURIComponent(`Hi ${data.order?.fullName || "there"}, we’d love to hear about your HUME order #${data.order?.orderNumber || selectedOrder.orderNumber}. Share your overall experience and review each fragrance here: ${data.reviewUrl}`);
      const whatsappUrl = `https://wa.me/${whatsappPhone}?text=${message}`;
      if (whatsappTab) whatsappTab.location.href = whatsappUrl;
      else window.location.href = whatsappUrl;
      toast({ title: "Review message prepared", description: "WhatsApp opened with the order-specific review link." });
    } catch (error) {
      toast({ title: "WhatsApp review message could not be prepared", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setIsSendingReview(false);
    }
  };

  const handleRemoveOrder = async () => {
    if (!selectedOrder) return;
    const confirmed = window.confirm(
      `Remove order ${selectedOrder.orderNumber}? This is useful for flow tests, but it will delete the order record from admin.`,
    );
    if (!confirmed) return;

    setIsUpdating(true);
    try {
      const res = await fetch(`/api/admin/orders/${selectedOrder.id}`, {
        method: "DELETE",
      });
      if (!res.ok) throw new Error("Failed to remove order");
      window.location.reload();
    } catch (error) {
      console.error(error);
    } finally {
      setIsUpdating(false);
    }
  };

  // Calculate earnings stats
  const paidStatuses = new Set(["processing", "packed", "shipped", "delivered", "complete", "payment_authorized"]);
  const paidOrders = orderRows.filter((o) => paidStatuses.has(o.status));
  const totalEarnings = paidOrders.reduce((sum, order) => {
    const partialCod = getPartialCodBreakdown(order);
    if (!partialCod) return sum + Number(order.grandTotal || 0);
    return sum + (partialCod.codCollected ? partialCod.total : partialCod.prepaid);
  }, 0);
  const totalCount = paidOrders.length;
  const aov = totalCount > 0 ? totalEarnings / totalCount : 0;

  // Pending checkout count
  const pendingOrders = orderRows.filter((o) => ["whatsapp_initiated", "payment_pending"].includes(o.status));
  const pendingCount = pendingOrders.length;
  const partialCodOrders = orderRows.filter((order) => isPartialCodOrder(order));
  const outstandingCod = partialCodOrders.reduce((sum, order) => {
    const breakdown = getPartialCodBreakdown(order);
    return sum + (breakdown && breakdown.advanceReceived && !breakdown.codCollected ? breakdown.codBalance : 0);
  }, 0);
  const latestRevertibleStatusAudit = selectedOrder
    ? orderAudits.find((audit) => {
        const beforeStatus = audit.beforeSnapshot?.status;
        const afterStatus = audit.afterSnapshot?.status;
        return (
          ["status", "status_reversal"].includes(audit.changeType) &&
          typeof beforeStatus === "string" &&
          beforeStatus !== afterStatus &&
          afterStatus === selectedOrder.status
        );
      })
    : undefined;
  const previousOrderStatus = typeof latestRevertibleStatusAudit?.beforeSnapshot?.status === "string"
    ? latestRevertibleStatusAudit.beforeSnapshot.status
    : null;

  return (
    <div className="space-y-6 md:space-y-4">
      {/* Top Stats Cards */}
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 md:gap-2.5 lg:grid-cols-5">
        {/* Total Earnings */}
        <div className="relative overflow-hidden rounded-[20px] border border-[#b9f6ce]/15 bg-[#19191c] p-4 shadow-[inset_0_1px_rgba(255,255,255,.04)] sm:p-5 md:rounded-2xl md:p-4 lg:p-3.5">
          <div className="absolute -right-5 -top-8 h-24 w-24 rounded-full bg-emerald-400/10 blur-2xl" />
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Total Earnings</p>
          <p className="mt-2 text-xl font-semibold text-white sm:text-2xl md:mt-1.5 md:text-xl">{formatINR(totalEarnings)}</p>
          <p className="mt-1 text-xs font-medium text-emerald-400 md:text-[11px]">From {totalCount} paid orders</p>
        </div>

        <div className="relative overflow-hidden rounded-[20px] border border-emerald-400/15 bg-[#19191c] p-4 shadow-[inset_0_1px_rgba(255,255,255,.04)] sm:p-5 md:rounded-2xl md:p-4 lg:p-3.5">
          <div className="absolute -right-5 -top-8 h-24 w-24 rounded-full bg-emerald-400/10 blur-2xl" />
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200/45">Partial COD</p>
          <p className="mt-2 text-xl font-semibold text-white sm:text-2xl md:mt-1.5 md:text-xl">{partialCodOrders.length}</p>
          <p className="mt-1 text-xs font-medium text-amber-300/90 md:text-[11px]">{formatINR(outstandingCod)} COD outstanding</p>
        </div>

        {/* Paid Orders */}
        <div className="relative overflow-hidden rounded-[20px] border border-[#c5a9ff]/15 bg-[#19191c] p-4 shadow-[inset_0_1px_rgba(255,255,255,.04)] sm:p-5 md:rounded-2xl md:p-4 lg:p-3.5">
          <div className="absolute -right-5 -top-8 h-24 w-24 rounded-full bg-[#c5a9ff]/10 blur-2xl" />
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Paid Orders</p>
          <p className="mt-2 text-xl font-semibold text-white sm:text-2xl md:mt-1.5 md:text-xl">{totalCount}</p>
          <p className="mt-1 text-xs text-white/35 md:text-[11px]">Successfully processed</p>
        </div>

        {/* Average Order Value */}
        <div className="relative overflow-hidden rounded-[20px] border border-[#70d6ff]/15 bg-[#19191c] p-4 shadow-[inset_0_1px_rgba(255,255,255,.04)] sm:p-5 md:rounded-2xl md:p-4 lg:p-3.5">
          <div className="absolute -right-5 -top-8 h-24 w-24 rounded-full bg-sky-400/10 blur-2xl" />
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Avg. Order Value</p>
          <p className="mt-2 text-xl font-semibold text-white sm:text-2xl md:mt-1.5 md:text-xl">{formatINR(aov)}</p>
          <p className="mt-1 text-xs text-white/35 md:text-[11px]">Average basket size</p>
        </div>

        {/* Pending Checkout */}
        <div className="relative overflow-hidden rounded-[20px] border border-[#f2d56b]/15 bg-[#19191c] p-4 shadow-[inset_0_1px_rgba(255,255,255,.04)] sm:p-5 md:rounded-2xl md:p-4 lg:p-3.5">
          <div className="absolute -right-5 -top-8 h-24 w-24 rounded-full bg-amber-400/10 blur-2xl" />
          <p className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/30">Pending Checkout</p>
          <p className="mt-2 text-xl font-semibold text-white sm:text-2xl md:mt-1.5 md:text-xl">{pendingCount}</p>
          <p className="mt-1 text-xs font-medium text-amber-400/90 md:text-[11px]">Abandoned/Initiated intents</p>
        </div>
      </div>

      <div className="overflow-hidden rounded-[22px] border border-white/10 bg-[#19191c] shadow-[inset_0_1px_rgba(255,255,255,.04),0_24px_55px_rgba(0,0,0,.16)]">
      {isSelectionMode ? (
        <div className="flex flex-col gap-3 border-b border-white/10 bg-white/[0.04] px-4 py-3 sm:flex-row sm:items-center sm:justify-between sm:px-6 md:gap-2 md:px-4 md:py-2.5">
          <div>
            <p className="text-sm font-semibold text-white">{selectedOrderIds.length} selected</p>
            <p className="text-xs text-white/35">Tap more rows to add or remove them from this batch.</p>
          </div>
          <div className="flex gap-2">
            <Button
              type="button"
              variant="outline"
              onClick={cancelOrderSelection}
              disabled={isUpdating}
              className="rounded-xl border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.07]"
            >
              Cancel
            </Button>
            <Button
              type="button"
              onClick={handleBulkRemoveOrders}
              disabled={isUpdating || selectedOrderIds.length === 0}
              className="rounded-xl bg-red-500 text-white hover:bg-red-600"
            >
              <Trash2 className="mr-2 h-4 w-4" />
              Delete Selected
            </Button>
          </div>
        </div>
      ) : null}
      <div className="space-y-3 p-3 md:hidden">
        {orderRows.length === 0 ? (
          <div className="flex min-h-72 flex-col items-center justify-center rounded-2xl border border-white/[0.07] bg-[#171719] px-6 text-center">
            <div className="rounded-full border border-white/[0.07] bg-white/[0.035] p-5">
              <Package className="h-7 w-7 text-white/25" />
            </div>
            <p className="mt-4 text-base font-semibold text-white/55">No confirmed orders</p>
            <p className="mt-1 text-[9px] font-bold uppercase tracking-[0.18em] text-white/25">System is ready for new orders</p>
          </div>
        ) : orderRows.map((order) => {
          const isSelected = selectedOrderIds.includes(order.id);

          return (
            <article
              key={order.id}
              className={`relative cursor-pointer overflow-hidden rounded-2xl border p-4 shadow-[inset_0_1px_rgba(255,255,255,.04),0_12px_28px_rgba(0,0,0,.14)] transition active:scale-[0.99] ${
                isSelected
                  ? "border-emerald-300/35 bg-emerald-400/[0.09]"
                  : "border-white/[0.08] bg-[linear-gradient(145deg,rgba(197,169,255,.055),rgba(24,24,27,.98)_42%)]"
              }`}
              onPointerDown={(event) => {
                if (event.button !== 0 || isSelectionMode) return;
                longPressTriggeredRef.current = false;
                clearLongPressTimer();
                longPressTimerRef.current = window.setTimeout(() => beginOrderSelection(order.id), 520);
              }}
              onPointerUp={clearLongPressTimer}
              onPointerCancel={clearLongPressTimer}
              onPointerLeave={clearLongPressTimer}
              onContextMenu={(event) => {
                event.preventDefault();
                beginOrderSelection(order.id);
              }}
              onClick={() => handleOrderRowClick(order)}
            >
              <div className="flex min-w-0 items-start justify-between gap-3">
                <div className="min-w-0">
                  <span className="inline-flex max-w-full break-all rounded-lg border border-white/10 bg-black/20 px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-[0.1em] text-white/65">{order.orderNumber}</span>
                  <p className="mt-2 text-[10px] font-medium text-white/35">{format(new Date(order.createdAt), "MMM d, yyyy · h:mm a")}</p>
                </div>
                <div className="flex shrink-0 items-center gap-2">
                  {isSelectionMode ? (
                    <span className={`flex h-6 w-6 items-center justify-center rounded-md border ${isSelected ? "border-emerald-300 bg-emerald-300 text-black" : "border-white/20 bg-white/[0.03] text-transparent"}`}>
                      {isSelected ? <CheckCircle2 className="h-4 w-4" /> : null}
                    </span>
                  ) : null}
                  {getOrderStatusBadge(order)}
                  {emailWarning(order)}
                </div>
              </div>

              <div className="mt-4 border-t border-white/[0.07] pt-4">
                <p className="break-words text-lg font-semibold leading-6 text-white">{order.fullName || "Guest"}</p>
                <p className="mt-0.5 break-all text-[11px] font-medium text-white/40">{displayPhoneNumber(order.phone) || order.email || "No contact"}</p>
              </div>

              <div className="mt-4 flex min-w-0 items-end justify-between gap-3 border-t border-white/[0.07] pt-3">
                <div className="min-w-0 flex-1">
                  <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-white/25">Tracking</p>
                  {order.trackingNumber ? <p className="mt-1.5 break-all text-[10px] font-bold leading-4 text-sky-200"><Truck className="mr-1 inline h-3 w-3" />{order.trackingNumber}</p> : <p className="mt-1.5 text-[11px] text-white/35">Not added</p>}
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-[8px] font-bold uppercase tracking-[0.16em] text-white/25">Total</p>
                  <p className="mt-1 text-xl font-semibold tracking-tight text-white">{formatINR(Number(order.grandTotal))}</p>
                </div>
              </div>
            </article>
          );
        })}
      </div>

      <div className="hidden overflow-x-auto bg-[#121214] px-3 pb-3 md:block md:px-2 md:pb-2">
        <Table className="min-w-[900px] border-separate border-spacing-y-2">
          <TableHeader className="bg-transparent">
            <TableRow className="border-0 bg-[#202023] shadow-[inset_0_1px_rgba(255,255,255,.035)] hover:bg-[#202023] [&>th:first-child]:rounded-l-xl [&>th:last-child]:rounded-r-xl">
              {isSelectionMode ? (
                <TableHead className="w-12 px-6 py-5 md:px-2 md:py-3">
                  <span className="sr-only">Selected</span>
                </TableHead>
              ) : null}
              <TableHead className="w-[120px] px-6 py-5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/55 md:px-2 md:py-3">Order ID</TableHead>
              <TableHead className="px-4 py-5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/55 md:px-2 md:py-3">Date</TableHead>
              <TableHead className="px-4 py-5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/55 md:px-2 md:py-3">Customer</TableHead>
              <TableHead className="px-4 py-5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/55 md:px-2 md:py-3">Tracking</TableHead>
              <TableHead className="px-6 py-5 text-right text-[10px] font-bold uppercase tracking-[0.18em] text-white/55 md:px-2 md:py-3">Total</TableHead>
              <TableHead className="px-4 py-5 text-[10px] font-bold uppercase tracking-[0.18em] text-white/55 md:px-2 md:py-3">Payment</TableHead>
              <TableHead className="px-6 py-5 text-center text-[10px] font-bold uppercase tracking-[0.18em] text-white/55 md:px-2 md:py-3">Status</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {orderRows.length === 0 ? (
              <TableRow className="hover:bg-transparent">
                <TableCell colSpan={isSelectionMode ? 8 : 7} className="h-[400px] text-center">
                  <div className="flex flex-col items-center justify-center space-y-3">
                    <div className="rounded-full bg-white/[0.03] p-6 border border-white/5 shadow-2xl">
                      <Package className="h-8 w-8 text-white/20" />
                    </div>
                    <div className="space-y-1">
                      <p className="text-xl text-white/40">No confirmed orders</p>
                      <p className="text-[10px] text-white/20 uppercase tracking-[0.2em] font-bold">System is ready for new orders</p>
                    </div>
                  </div>
                </TableCell>
              </TableRow>
            ) : (
              orderRows.map((order) => {
                const isSelected = selectedOrderIds.includes(order.id);
                const partialCod = getPartialCodBreakdown(order);

                return (
                  <TableRow
                    key={order.id}
                    className={`group cursor-pointer overflow-hidden rounded-2xl border-y border-white/[0.075] bg-[linear-gradient(145deg,rgba(197,169,255,.055),rgba(24,24,27,.98)_38%)] shadow-[inset_0_1px_rgba(255,255,255,.045),0_10px_24px_rgba(0,0,0,.15)] outline outline-1 outline-white/[0.035] transition-[transform,filter,box-shadow] duration-200 hover:-translate-y-px hover:brightness-110 hover:shadow-[inset_0_1px_rgba(255,255,255,.065),0_15px_32px_rgba(0,0,0,.22)] [&>td:first-child]:rounded-l-2xl [&>td:last-child]:rounded-r-2xl ${
                      isSelected ? "border-l-2 border-l-emerald-300 bg-emerald-400/[0.10] hover:bg-emerald-400/[0.13]" : getOrderRowTone(order.status)
                    }`}
                    onPointerDown={(event) => {
                      if (event.button !== 0 || isSelectionMode) return;
                      longPressTriggeredRef.current = false;
                      clearLongPressTimer();
                      longPressTimerRef.current = window.setTimeout(() => beginOrderSelection(order.id), 520);
                    }}
                    onPointerUp={clearLongPressTimer}
                    onPointerCancel={clearLongPressTimer}
                    onPointerLeave={clearLongPressTimer}
                    onContextMenu={(event) => {
                      event.preventDefault();
                      beginOrderSelection(order.id);
                    }}
                    onClick={() => handleOrderRowClick(order)}
                  >
                    {isSelectionMode ? (
                      <TableCell className="px-6 py-5 md:px-2 md:py-3">
                        <span
                          className={`flex h-5 w-5 items-center justify-center rounded-md border text-[11px] font-bold ${
                            isSelected
                              ? "border-emerald-300 bg-emerald-300 text-black"
                              : "border-white/20 bg-white/[0.03] text-transparent"
                          }`}
                        >
                          {isSelected ? <CheckCircle2 className="h-3.5 w-3.5" /> : null}
                        </span>
                      </TableCell>
                    ) : null}
                    <TableCell className="px-6 py-6 md:px-2 md:py-3"><span className="inline-flex rounded-lg border border-white/10 bg-black/20 px-2.5 py-1.5 font-mono text-[10px] font-bold tracking-wider text-white/65 md:px-1.5 md:py-1 md:text-[9px]">{order.orderNumber}</span></TableCell>
                    <TableCell className="px-4 py-3 text-[11px] font-medium text-white/55 md:px-2 md:text-[10px]">
                      {format(new Date(order.createdAt), "MMM d, h:mm a")}
                    </TableCell>
                    <TableCell className="px-4 py-3 md:px-2">
                      <div className="flex flex-col gap-0.5">
                        <span className="text-sm font-semibold text-white transition-colors group-hover:text-[#d9c8ff] md:text-xs">{order.fullName || "Guest"}</span>
                        <span className="text-[11px] font-medium tracking-tight text-white/45 md:text-[10px]">{displayPhoneNumber(order.phone) || order.email || "No contact"}</span>
                      </div>
                    </TableCell>
                    <TableCell className="px-4 py-3 md:px-2">
                      {order.trackingNumber ? (
                        <span className="inline-flex items-center gap-1 rounded-full border border-blue-400/20 bg-blue-400/10 px-2.5 py-1 text-[10px] font-bold uppercase tracking-[0.14em] text-blue-200">
                          <Truck className="h-3 w-3" />
                          {order.trackingNumber}
                        </span>
                      ) : (
                        <span className="text-[11px] text-white/40">Not added</span>
                      )}
                    </TableCell>
                    <TableCell className="px-6 py-3 text-right text-base font-semibold tracking-tight text-white md:px-2 md:text-sm">
                      {formatINR(Number(order.grandTotal))}
                    </TableCell>
                    <TableCell className="px-4 py-3 md:px-2">
                      {partialCod ? (
                        <div className="min-w-[125px] text-[10px] leading-5 md:min-w-[108px] md:leading-4">
                          <p className={partialCod.advanceReceived ? "font-semibold text-emerald-300" : "font-semibold text-amber-300"}>{partialCod.advanceReceived ? `${formatINR(partialCod.prepaid)} received` : `${formatINR(partialCod.prepaid)} pending`}</p>
                          <p className="text-white/35">{formatINR(partialCod.codBalance)} on delivery</p>
                        </div>
                      ) : (
                        <span className="text-[11px] font-medium text-white/50 md:text-[10px]">{order.paymentMethod || "Not selected"}</span>
                      )}
                    </TableCell>
                    <TableCell className="px-6 py-3 text-center md:px-2">
                      {getOrderStatusBadge(order)}
                      {emailWarning(order)}
                    </TableCell>
                  </TableRow>
                );
              })
            )}
          </TableBody>
        </Table>
      </div>

      <Sheet open={!!selectedOrder} onOpenChange={(open) => {
        if (!open && isSavingTracking) return;
        if (!open) {
          if (requestedOrder) {
            const url = new URL(window.location.href);
            url.searchParams.delete("orderId");
            router.replace(url.pathname + url.search, { scroll: false });
          }
          activityRequestRef.current += 1;
          setSelectedOrder(null);
          setIsEditing(false);
          setCustomerActivity([]);
          setOrderAudits([]);
          setActivityError("");
          setIsActivityLoading(false);
        }
      }}>
        <SheetContent className="admin-shell w-full overflow-y-auto border-l border-white/[0.08] bg-[radial-gradient(circle_at_top_right,rgba(139,92,246,.10),transparent_28%),linear-gradient(180deg,#17171a_0%,#111113_100%)] p-0 text-white shadow-[-36px_0_100px_rgba(0,0,0,.58)] sm:max-w-2xl md:max-w-2xl [&>button]:right-5 [&>button]:top-5 [&>button]:z-30 [&>button]:rounded-full [&>button]:border [&>button]:border-white/25 [&>button]:bg-[#29292e] [&>button]:p-3 [&>button]:text-white [&>button]:opacity-100 [&>button]:shadow-[0_8px_24px_rgba(0,0,0,.45)] [&>button]:backdrop-blur-xl [&>button]:transition [&>button]:hover:border-[#c5a9ff]/45 [&>button]:hover:bg-[#3a3545] [&>button]:hover:text-white [&>button>svg]:h-5 [&>button>svg]:w-5 [&>button>svg]:stroke-[2.5] md:[&>button]:right-4 md:[&>button]:top-4 md:[&>button]:p-2.5 md:[&>button>svg]:h-4 md:[&>button>svg]:w-4">
          {selectedOrder && (
            <>
              <SheetHeader className="sticky top-0 z-20 border-b border-white/[0.07] bg-[#151518]/90 px-4 py-4 pr-16 text-left sm:px-6 sm:py-5 sm:pr-20 md:px-5 md:py-3 md:pr-16">
                <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between md:gap-2">
                  <div className="min-w-0">
                    <div className="mb-2 flex items-center gap-2 text-[8px] font-bold uppercase tracking-[0.22em] text-[#c9b3ff]/65 md:mb-1.5">
                      <span className="h-1.5 w-1.5 rounded-full bg-[#b99cff] shadow-[0_0_12px_rgba(185,156,255,.8)]" />
                      Order workspace
                    </div>
                    <div className="flex flex-wrap items-center gap-2.5 md:gap-2">
                      <SheetTitle className="font-sans text-xl font-semibold tracking-[-0.025em] text-white sm:text-2xl md:text-xl">
                        <button
                          type="button"
                          onClick={() => void copyText(selectedOrder.orderNumber, "Order ID copied")}
                          title="Copy order ID"
                          aria-label={`Copy order ID ${selectedOrder.orderNumber}`}
                          className="group inline-flex items-center gap-2 rounded-md text-left transition hover:text-[#ddceff] focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#c9b3ff]/60"
                        >
                          #{selectedOrder.orderNumber}
                          <Copy className="h-3.5 w-3.5 text-white/30 transition group-hover:text-[#ddceff]" />
                        </button>
                      </SheetTitle>
                      {getOrderStatusBadge(selectedOrder)}
                      {emailWarning(selectedOrder)}
                    </div>
                    <SheetDescription className="mt-1.5 text-[11px] font-medium text-white/35 md:mt-1 md:text-[10px]">
                      Placed {format(new Date(selectedOrder.createdAt), "MMMM d, yyyy 'at' h:mm a")}
                    </SheetDescription>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="rounded-lg border border-white/[0.07] bg-white/[0.035] px-3 py-1.5 text-right md:px-2.5 md:py-1">
                      <p className="text-[8px] font-bold uppercase tracking-[0.18em] text-white/30">Order value</p>
                      <p className="text-sm font-semibold text-white md:text-xs">{formatINR(Number(selectedOrder.grandTotal || 0))}</p>
                    </div>
                    <Button
                      variant="outline"
                      size="sm"
                      disabled={isUpdating} onClick={() => { setEditForm({ ...selectedOrder, fulfillmentCarrier: selectedOrder.fulfillmentCarrier || "shiprocket" });  setIsEditing(!isEditing); }}
                      className={`h-10 rounded-lg px-3.5 text-[9px] font-bold uppercase tracking-[0.15em] transition md:h-9 md:px-3 ${isEditing ? "border-white/10 bg-white/[0.04] text-white/60 hover:bg-white/[0.08] hover:text-white" : "border-[#c9b3ff]/25 bg-[#c9b3ff]/10 text-[#ddceff] hover:bg-[#c9b3ff]/15 hover:text-white"}`}
                    >
                      {isEditing ? "Cancel edit" : "Edit order"}
                    </Button>
                  </div>
                </div>
              </SheetHeader>

              <div className="space-y-3 px-4 py-3 sm:px-6 sm:py-4 md:space-y-2.5 md:px-5 md:py-3">
                <div className="flex flex-wrap items-start gap-2 md:gap-1.5 md:[&_button]:px-2.5 md:[&_button]:py-1.5 md:[&_button]:text-xs">
                  <CustomerLinkButton key={selectedOrder.id} scope="order" resourceId={selectedOrder.id} />
                  <RepeatOrderAction key={`repeat:${selectedOrder.id}`} order={selectedOrder} products={productOptions} />
                </div>
                <ExternalPaymentPanel key={`${selectedOrder.id}:${selectedOrder.updatedAt}`} order={selectedOrder} onUpdate={order=>{setSelectedOrder(order);setOrderRows(rows=>rows.map(row=>row.id===order.id?order:row));setEditForm({...order});void loadCustomerActivity(order.id);}}/>
                <div className="md:[&_button]:px-2.5 md:[&_button]:py-1.5 md:[&_button]:text-xs md:[&_input]:px-3 md:[&_input]:py-2 md:[&_input]:text-xs">
                  <ManualPaymentPanel order={selectedOrder} onUpdate={(order) => { setSelectedOrder(order); setOrderRows(rows => rows.map(row => row.id === order.id ? order : row)); }} />
                </div>
                {(() => {
                  const partialCod = getPartialCodBreakdown(selectedOrder);
                  if (!partialCod) return null;
                  return (
                    <div className="rounded-3xl border border-emerald-400/20 bg-[linear-gradient(135deg,rgba(16,185,129,.10),rgba(245,158,11,.05))] p-5 md:rounded-2xl md:p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div><p className="text-[10px] font-bold uppercase tracking-[0.2em] text-emerald-200/55">{partialCod.prepaidPercent}% Prepaid + {partialCod.codPercent}% COD</p><p className="mt-1 text-xs text-white/40">{partialCod.advanceReceived ? "Advance payment confirmed" : "Advance payment is still pending"}</p></div>
                        <WalletCards className="h-5 w-5 text-emerald-300" />
                      </div>
                      <div className="mt-4 grid grid-cols-3 gap-2 md:mt-3">
                        <div className="rounded-xl bg-black/20 p-3 md:p-2.5"><p className="text-[9px] uppercase tracking-wider text-white/30">Order total</p><p className="mt-1 text-sm font-semibold text-white md:text-xs">{formatINR(partialCod.total)}</p></div>
                        <div className="rounded-xl bg-black/20 p-3 md:p-2.5"><p className="text-[9px] uppercase tracking-wider text-white/30">{partialCod.prepaidPercent}% prepaid</p><p className={`mt-1 text-sm font-semibold md:text-xs ${partialCod.advanceReceived ? "text-emerald-300" : "text-amber-300"}`}>{formatINR(partialCod.prepaid)}</p></div>
                        <div className="rounded-xl bg-black/20 p-3 md:p-2.5"><p className="text-[9px] uppercase tracking-wider text-white/30">COD balance</p><p className="mt-1 text-sm font-semibold text-amber-200 md:text-xs">{partialCod.codCollected ? "Collected" : formatINR(partialCod.codBalance)}</p></div>
                      </div>
                    </div>
                  );
                })()}

                <div className="space-y-3 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-4 sm:p-5 md:space-y-2 md:p-4">
                  <h4 className="font-bold text-[10px] uppercase tracking-[0.2em] text-white/30">Checkout Origin</h4>
                  <div className="space-y-2 text-sm md:space-y-1.5 md:text-xs">
                    <div className="flex justify-between gap-4">
                      <span className="text-white/40">Site</span>
                      <span className="font-medium text-white">{getOrderHost(selectedOrder)}</span>
                    </div>
                    <div className="break-all text-xs text-white/35">{selectedOrder.path || "No path captured"}</div>
                  </div>
                </div>

                {isEditing ? (
                  <form onSubmit={(event) => { event.preventDefault(); void handleSaveEdit(); }} className="space-y-6 animate-in fade-in slide-in-from-top-2 duration-300 md:space-y-4"><fieldset disabled={isUpdating} className="min-w-0">
                    <div className="space-y-5 rounded-2xl border border-primary/20 bg-primary/[0.03] p-4 sm:rounded-3xl sm:p-6 md:space-y-4 md:rounded-2xl md:p-4 md:[&_input]:px-3 md:[&_input]:py-2.5 md:[&_input]:text-xs md:[&_select]:px-3 md:[&_select]:py-2.5 md:[&_select]:text-xs md:[&_textarea]:px-3 md:[&_textarea]:py-2.5 md:[&_textarea]:text-xs">
                      <h4 className="font-bold text-[10px] uppercase tracking-[0.2em] text-primary/60">Edit customer & delivery</h4>
                      <div className="grid gap-4 sm:grid-cols-2 md:gap-3 [&>div]:sm:col-span-2 [&>label]:sm:col-span-2 [&>fieldset]:sm:col-span-2">
                        <div className="space-y-2">
                          <label htmlFor="order-edit-1" className="text-[9px] uppercase font-bold text-white/60 ml-1 tracking-widest">Full Name</label>
                          <input id="order-edit-1"
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/40 text-white placeholder:text-white/20"
                            required value={editForm.fullName || ""}
                            onChange={(e) => setEditForm({ ...editForm, fullName: e.target.value })}
                          />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-2">
                          <div className="space-y-2">
                            <label htmlFor="order-edit-2" className="text-[9px] uppercase font-bold text-white/60 ml-1 tracking-widest">Primary Phone</label>
                            <input id="order-edit-2"
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/40 text-white"
                              required type="tel" value={displayPhoneNumber(editForm.phone)}
                              onChange={(e) => setEditForm({ ...editForm, phone: displayPhoneNumber(e.target.value) })}
                            />
                          </div>
                          <div className="space-y-2">
                            <label htmlFor="order-edit-3" className="text-[9px] uppercase font-bold text-white/60 ml-1 tracking-widest">Alternate Phone</label>
                            <input id="order-edit-3"
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/40 text-white"
                              value={displayPhoneNumber(editForm.alternatePhone)}
                              placeholder="Optional"
                              onChange={(e) => setEditForm({ ...editForm, alternatePhone: displayPhoneNumber(e.target.value) })}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label htmlFor="order-edit-4" className="text-[9px] uppercase font-bold text-white/60 ml-1 tracking-widest">Email</label>
                          <input id="order-edit-4"
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/40 text-white"
                            type="email" value={editForm.email || ""}
                            onChange={(e) => setEditForm({ ...editForm, email: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label htmlFor="order-edit-5" className="text-[9px] uppercase font-bold text-white/60 ml-1 tracking-widest">Address Line 1</label>
                          <input id="order-edit-5"
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/40 text-white"
                            required value={editForm.addressLine1 || ""}
                            placeholder="House / street / area"
                            onChange={(e) => setEditForm({ ...editForm, addressLine1: e.target.value })}
                          />
                        </div>
                        <div className="space-y-2">
                          <label htmlFor="order-edit-6" className="text-[9px] uppercase font-bold text-white/60 ml-1 tracking-widest">Address Line 2</label>
                          <input id="order-edit-6"
                            className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/40 text-white"
                            value={editForm.addressLine2 || ""}
                            placeholder="Landmark / apartment / optional"
                            onChange={(e) => setEditForm({ ...editForm, addressLine2: e.target.value })}
                          />
                        </div>
                        <div className="grid gap-4 sm:grid-cols-3">
                          <div className="space-y-2">
                            <label htmlFor="order-edit-7" className="text-[9px] uppercase font-bold text-white/60 ml-1 tracking-widest">City</label>
                            <input id="order-edit-7"
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/40 text-white"
                              required value={editForm.city || ""}
                              onChange={(e) => setEditForm({ ...editForm, city: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2">
                            <label htmlFor="order-edit-8" className="text-[9px] uppercase font-bold text-white/60 ml-1 tracking-widest">State</label>
                            <input id="order-edit-8"
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/40 text-white"
                              required value={editForm.state || ""}
                              onChange={(e) => setEditForm({ ...editForm, state: e.target.value })}
                            />
                          </div>
                          <div className="space-y-2">
                            <label htmlFor="order-edit-9" className="text-[9px] uppercase font-bold text-white/60 ml-1 tracking-widest">Pincode</label>
                            <input id="order-edit-9"
                              className="w-full bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/40 text-white"
                              required inputMode="numeric" pattern="[0-9]{6}" value={editForm.pincode || ""}
                              onChange={(e) => setEditForm({ ...editForm, pincode: e.target.value.replace(/\D/g, "").slice(0, 6) })}
                            />
                          </div>
                        </div>
                        <div className="space-y-2">
                          <label htmlFor="order-edit-10" className="text-[9px] uppercase font-bold text-white/60 ml-1 tracking-widest">Order Notes</label>
                          <textarea id="order-edit-10"
                            className="min-h-24 w-full resize-y bg-white/5 border border-white/10 rounded-xl px-4 py-3 text-sm focus:outline-none focus:ring-1 focus:ring-primary/40 text-white placeholder:text-white/20"
                            value={editForm.notes || ""}
                            placeholder="Delivery instruction or customer change request"
                            onChange={(e) => setEditForm({ ...editForm, notes: e.target.value })}
                          />
                        </div>
                        <fieldset disabled={selectedOrder.checkoutChannel === MANUAL_LINK_CHANNEL} className="space-y-3 border-t border-white/10 pt-5 disabled:opacity-60">
                          <div><h5 className="text-[10px] font-bold uppercase tracking-[0.18em] text-primary/60">Order items</h5><p className="mt-1 text-xs text-white/30">Existing items keep their order price. New products use the current catalogue price.</p></div>
                          {(editForm.cartSnapshot || []).map((item, index) => (
                            <div key={`${item.id}-${index}`} className="grid grid-cols-[48px_1fr_64px_38px] items-center gap-2 rounded-xl border border-white/8 bg-black/20 p-2.5">
                              <span className="relative h-12 w-12 overflow-hidden rounded-lg bg-white/5">{item.image ? <Image src={item.image} alt={item.name} fill unoptimized sizes="48px" className="object-cover" /> : <span className="flex h-full items-center justify-center text-[9px] text-white/50">No image</span>}</span><div className="min-w-0"><p className="text-sm font-medium text-white">{item.name}</p><p className="mt-0.5 text-[10px] text-white/30">{item.isGift ? "Complimentary gift" : `${formatINR(item.price)} each`}</p>{item.sampleSelections?.length ? <p className="mt-1 text-xs leading-5 text-white/60">{[...item.sampleSelections].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })).map(sample => sample.name).join(", ")}</p> : null}</div>
                              <input type="number" min="1" max="100" value={item.quantity} onChange={(event) => updateEditItem(index, { quantity: Math.min(100, Math.max(1, Math.trunc(Number(event.target.value)) || 1)) })} disabled={item.isGift} aria-label={`Quantity for ${item.name}`} className="h-9 rounded-lg border border-white/10 bg-white/5 px-2 text-center text-xs text-white outline-none" />
                              <Button type="button" size="icon" variant="ghost" onClick={() => removeEditItem(index)} disabled={(editForm.cartSnapshot || []).length <= 1} aria-label={`Remove ${item.name}`} className="h-9 w-9 text-rose-300"><Trash2 className="h-4 w-4" /></Button>
                            </div>
                          ))}
                          <OrderProductPicker products={productOptions} onAdd={addEditProduct} />
                        </fieldset>
                        {selectedOrder.checkoutChannel === MANUAL_LINK_CHANNEL && <p className="rounded-xl border border-amber-300/20 bg-amber-300/5 p-3 text-sm text-amber-100">Products, totals and payment mode are locked to the Razorpay link. You can still edit customer and delivery details.</p>}
                        <div className="grid gap-4 border-t border-white/10 pt-5 sm:grid-cols-2">
                          <label className="space-y-2"><span className="text-[9px] font-bold uppercase tracking-widest text-white/30">Coupon code</span><input disabled={selectedOrder.checkoutChannel === MANUAL_LINK_CHANNEL} value={editForm.appliedCouponCode || ""} onChange={(e) => setEditForm({ ...editForm, appliedCouponCode: e.target.value.toUpperCase() })} placeholder="No coupon" className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none" /></label>
                          <label className="space-y-2"><span className="text-[9px] font-bold uppercase tracking-widest text-white/30">Shipping fee</span><input type="number" min="0" step="0.01" disabled={selectedOrder.checkoutChannel === MANUAL_LINK_CHANNEL} value={editForm.shippingFee || "0"} onChange={(e) => setEditForm({ ...editForm, shippingFee: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none" /></label>
                          <label className="space-y-2"><span className="text-[9px] font-bold uppercase tracking-widest text-white/30">Shipping method</span><input value={editForm.shippingMethod || ""} onChange={(e) => setEditForm({ ...editForm, shippingMethod: e.target.value })} placeholder="Standard delivery" className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none" /></label>
                          <label className="space-y-2"><span className="text-[9px] font-bold uppercase tracking-widest text-white/30">Payment method</span><input disabled={selectedOrder.checkoutChannel === MANUAL_LINK_CHANNEL} value={editForm.paymentMethod || ""} onChange={(e) => setEditForm({ ...editForm, paymentMethod: e.target.value })} placeholder="Payment method" className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none" /></label>
                          <label className="space-y-2"><span className="text-[9px] font-bold uppercase tracking-widest text-white/30">Status</span><select value={editForm.status || "whatsapp_initiated"} onChange={(e) => setEditForm({ ...editForm, status: e.target.value })} className="w-full rounded-xl border border-white/10 bg-[#1c1c20] px-4 py-3 text-sm text-white outline-none"><option value="whatsapp_initiated">WhatsApp initiated</option><option value="payment_pending">Payment pending</option><option value="payment_failed">Payment failed</option><option value="payment_authorized">Payment authorized</option><option value="processing">Confirmed</option><option value="packed">Packed</option><option value="shipped">Shipped</option><option value="delivered">Delivered</option><option value="complete">Complete</option><option value="cancelled">Cancelled</option></select></label>
                          <label className="space-y-2"><span className="text-[9px] font-bold uppercase tracking-widest text-white/30">Manual adjustment</span><input type="number" step="0.01" disabled={selectedOrder.checkoutChannel === MANUAL_LINK_CHANNEL} value={editForm.manualAdjustment || "0"} onChange={(e) => setEditForm({ ...editForm, manualAdjustment: e.target.value })} className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none" /></label>
                        </div>
                        {Number(editForm.manualAdjustment || 0) !== 0 ? <label className="block space-y-2"><span className="text-[9px] font-bold uppercase tracking-widest text-white/30">Adjustment reason</span><input required value={editForm.adjustmentReason || ""} onChange={(e) => setEditForm({ ...editForm, adjustmentReason: e.target.value })} placeholder="Why is this adjustment needed?" className="w-full rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none" /></label> : null}
                        {capturedAmounts[selectedOrder.id] > 0 ? <div className="rounded-xl border border-amber-400/20 bg-amber-400/[0.05] p-4 text-xs text-amber-100/70"><p className="font-semibold text-amber-200">Paid order reconciliation</p><div className="mt-2 flex justify-between"><span>Captured payment</span><span>{formatINR(capturedAmounts[selectedOrder.id])}</span></div><div className="mt-1 flex justify-between"><span>Current order total</span><span>{formatINR(Number(selectedOrder.grandTotal || 0))}</span></div><p className="mt-2 text-[10px] text-amber-100/45">Saving does not refund or collect money automatically.</p></div> : null}
                        <label className="block space-y-2"><span className="text-[9px] font-bold uppercase tracking-widest text-white/30">Reason for change</span><textarea value={editForm.editReason || ""} onChange={(e) => setEditForm({ ...editForm, editReason: e.target.value })} placeholder="Required for financial changes to paid orders" className="min-h-20 w-full resize-y rounded-xl border border-white/10 bg-white/5 px-4 py-3 text-sm text-white outline-none" /></label>
                      </div>
                      <Button type="submit" disabled={isUpdating} className="w-full rounded-2xl bg-primary hover:bg-primary/90 text-primary-foreground h-12 font-bold text-[11px] tracking-[0.2em] uppercase shadow-lg shadow-primary/10">
                        {isUpdating ? "Saving changes…" : "Save changes"}
                      </Button>
                    </div>
                  </fieldset></form>
                ) : (
                  <>
                    {(() => {
                      const fullAddressParts = [
                        selectedOrder.addressLine1?.trim(),
                        selectedOrder.addressLine2?.trim(),
                        [selectedOrder.city?.trim(), selectedOrder.state?.trim(), selectedOrder.pincode?.trim()].filter(Boolean).join(", "),
                      ].filter(Boolean);
                      const fullAddress = fullAddressParts.join("\n");
                      const copyCustomerDeliveryDetails = [
                        selectedOrder.fullName?.trim(),
                        displayPhoneNumber(selectedOrder.phone).trim(),
                        fullAddressParts.join(" "),
                      ].filter(Boolean).join(" ");

                      return (
                        <div className="rounded-2xl border border-white/5 bg-white/[0.02] p-3 sm:p-4 md:p-3">
                          <div className="mb-2 flex items-center justify-between gap-3">
                            <h4 className="font-bold text-[10px] uppercase tracking-[0.16em] text-white/35">Customer & Delivery</h4>
                            {fullAddressParts.length > 0 ? (
                              <Button
                                type="button"
                                variant="ghost"
                                size="sm"
                                onClick={() => copyText(copyCustomerDeliveryDetails, "Customer details copied")}
                                className="h-7 px-2 text-[9px] font-bold uppercase tracking-wider text-emerald-300 hover:bg-white/5 hover:text-emerald-200"
                              >
                                <Copy className="mr-1.5 h-3 w-3" />
                                Copy
                              </Button>
                            ) : null}
                          </div>

                          <div className="grid gap-x-4 gap-y-2 sm:grid-cols-2 md:gap-y-1.5">
                            <div className="min-w-0">
                              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/35">Name</p>
                              <CopyableOrderValue label="name" value={selectedOrder.fullName} onCopy={copyText} className="mt-0.5 block max-w-full truncate text-left text-xs font-medium text-white" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/35">Email</p>
                              <CopyableOrderValue label="email" value={selectedOrder.email} onCopy={copyText} className="mt-0.5 block max-w-full truncate text-left text-xs font-medium text-white" />
                            </div>
                            <div className="min-w-0">
                              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/35">WhatsApp</p>
                              <CopyableOrderValue
                                label="WhatsApp"
                                value={displayPhoneNumber(selectedOrder.phone)}
                                copyValue={onlyDigits(selectedOrder.phone)}
                                onCopy={copyText}
                                className="mt-0.5 block max-w-full text-left text-xs font-medium text-white"
                              />
                            </div>
                            {selectedOrder.alternatePhone ? (
                              <div className="min-w-0">
                                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/35">Alternate phone</p>
                                <CopyableOrderValue
                                  label="alternate phone"
                                  value={displayPhoneNumber(selectedOrder.alternatePhone)}
                                  copyValue={onlyDigits(selectedOrder.alternatePhone)}
                                  onCopy={copyText}
                                  className="mt-0.5 block max-w-full text-left text-xs font-medium text-white"
                                />
                              </div>
                            ) : null}

                            <div className="border-t border-white/[0.06] pt-2 sm:col-span-2">
                              <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-white/35">Address</p>
                              {fullAddressParts.length > 0 ? (
                                <button
                                  type="button"
                                  onClick={() => copyText(fullAddress, "Full address copied")}
                                  className="mt-0.5 block w-full whitespace-pre-wrap break-words rounded-md text-left text-xs leading-5 text-white/80 transition hover:text-white focus:outline-none focus:ring-1 focus:ring-emerald-300/40"
                                  title="Click to copy full address"
                                >
                                  {fullAddress}
                                </button>
                              ) : (
                                <p className="mt-0.5 text-xs italic text-white/40">No destination address added</p>
                              )}
                            </div>

                            {selectedOrder.notes ? (
                              <div className="border-t border-white/[0.06] pt-2 sm:col-span-2">
                                <p className="text-[9px] font-semibold uppercase tracking-[0.12em] text-amber-200/65">Order notes</p>
                                <p className="mt-0.5 whitespace-pre-wrap break-words text-xs leading-5 text-white/80">{selectedOrder.notes}</p>
                              </div>
                            ) : null}
                          </div>
                        </div>
                      );
                    })()}

                    {isActivityLoading || activityError || customerActivity.length > 0 ? (
                    <div className="overflow-hidden rounded-2xl border border-[#c5a9ff]/15 bg-[linear-gradient(145deg,rgba(197,169,255,.075),rgba(255,255,255,.018))] sm:rounded-3xl md:rounded-2xl">
                      <div className="flex items-start justify-between gap-4 border-b border-white/[0.06] p-4 sm:p-5 md:gap-3 md:p-4">
                        <div className="flex items-center gap-3 md:gap-2.5">
                          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c5a9ff]/20 bg-[#c5a9ff]/10 text-[#d7c5ff] md:h-9 md:w-9">
                            <History className="h-4 w-4" />
                          </div>
                          <div>
                            <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d7c5ff]/75">Recent customer activity</h4>
                            <p className="mt-1 text-xs text-white/35 md:text-[11px]">Previous checkout attempts and orders from this customer.</p>
                          </div>
                        </div>
                        {!isActivityLoading && !activityError ? (
                          <span className="shrink-0 rounded-full border border-white/10 bg-white/[0.04] px-2.5 py-1 text-[10px] font-semibold text-white/50">
                            {customerActivity.length}
                          </span>
                        ) : null}
                      </div>

                      <div className="p-3 sm:p-4 md:p-3">
                        {isActivityLoading ? (
                          <div className="space-y-2 md:space-y-1.5">
                            {[0, 1, 2].map((item) => (
                              <div key={item} className="h-20 animate-pulse rounded-2xl border border-white/[0.05] bg-white/[0.035]" />
                            ))}
                          </div>
                        ) : activityError ? (
                          <div className="rounded-2xl border border-rose-400/15 bg-rose-400/[0.05] p-4 text-center">
                            <p className="text-xs text-rose-100/65">{activityError}</p>
                            <button type="button" onClick={() => void loadCustomerActivity(selectedOrder.id)} className="mt-3 rounded-lg border border-rose-300/20 px-3 py-1.5 text-[10px] font-bold uppercase tracking-wider text-rose-200 transition hover:bg-rose-300/10">Try again</button>
                          </div>
                        ) : customerActivity.length ? (
                          <div className="space-y-2">
                            {customerActivity.map((activity) => {
                              const isOrder = activity.type === "order";
                              const ActivityIcon = isOrder ? Package : ShoppingCart;
                              const itemSummary = activity.itemNames.length
                                ? `${activity.itemNames.join(", ")}${activity.itemCount > activity.itemNames.length ? ` +${activity.itemCount - activity.itemNames.length} more` : ""}`
                                : "No products captured";

                              return (
                                <div key={`${activity.type}-${activity.id}`} className="group rounded-2xl border border-white/[0.065] bg-black/15 p-3.5 transition hover:border-[#c5a9ff]/20 hover:bg-white/[0.035] md:rounded-xl md:p-3">
                                  <div className="flex items-start gap-3 md:gap-2.5">
                                    <div className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border md:h-8 md:w-8 ${isOrder ? "border-emerald-400/15 bg-emerald-400/[0.07] text-emerald-200" : "border-sky-400/15 bg-sky-400/[0.07] text-sky-200"}`}>
                                      <ActivityIcon className="h-4 w-4" />
                                    </div>
                                    <div className="min-w-0 flex-1">
                                      <div className="flex items-start justify-between gap-3">
                                        <div className="min-w-0">
                                          <p className="truncate text-sm font-semibold text-white md:text-xs">{activity.reference}</p>
                                          <div className="mt-1 flex items-center gap-1.5 text-[10px] text-white/35">
                                            <Clock3 className="h-3 w-3" />
                                            {format(new Date(activity.occurredAt), "dd MMM yyyy, h:mm a")}
                                          </div>
                                        </div>
                                        <div className="shrink-0 text-right">
                                          {activity.amount > 0 ? <p className="text-xs font-semibold text-white">{formatINR(activity.amount)}</p> : null}
                                          <span className={`mt-1 inline-flex rounded-full border px-2 py-0.5 text-[8px] font-bold uppercase tracking-[0.1em] ${isOrder ? "border-emerald-400/15 bg-emerald-400/[0.07] text-emerald-200/75" : "border-sky-400/15 bg-sky-400/[0.07] text-sky-200/75"}`}>
                                            {activity.status.replaceAll("_", " ")}
                                          </span>
                                        </div>
                                      </div>
                                      <p className="mt-2 line-clamp-2 text-[11px] leading-5 text-white/38">{itemSummary}</p>
                                      <div className="mt-2 flex items-center justify-between gap-3 text-[9px] uppercase tracking-[0.12em] text-white/25">
                                        <span>{isOrder ? "Previous order" : "Checkout activity"}</span>
                                        <span>{activity.itemCount} item{activity.itemCount === 1 ? "" : "s"}</span>
                                      </div>
                                    </div>
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        ) : null}
                      </div>
                    </div>
                    ) : null}

                    <div className="space-y-4 rounded-2xl border border-emerald-400/10 bg-emerald-400/[0.035] p-4 sm:rounded-3xl sm:p-6 md:space-y-3 md:rounded-2xl md:p-4">
                      <div className="flex items-center justify-between gap-3">
                        <div>
                          <h4 className="font-bold text-[10px] uppercase tracking-[0.2em] text-emerald-200/55">Shipping Desk</h4>
                          <p className="mt-1 text-xs text-white/35">Save tracking once the parcel is booked.</p>
                        </div>
                        {selectedOrder.trackingNumber ? (
                          <CheckCircle2 className="h-5 w-5 text-emerald-300" />
                        ) : (
                          <Truck className="h-5 w-5 text-white/35" />
                        )}
                      </div>

                      <div className="grid gap-3 sm:grid-cols-[0.8fr_1.2fr]">
                        <div className="space-y-2">
                          <label className="ml-1 text-[9px] font-bold uppercase tracking-widest text-white/30">
                            Carrier
                          </label>
                          <select
                            value={editForm.fulfillmentCarrier || "shiprocket"}
                            onChange={(event) =>
                              setEditForm({ ...editForm, fulfillmentCarrier: event.target.value })
                            }
                            className="h-11 w-full rounded-xl border border-white/10 bg-white/5 px-3 text-sm text-white outline-none focus:border-emerald-300/50 md:h-9 md:text-xs"
                          >
                            <option className="bg-[#111]" value="shiprocket">Shiprocket</option>
                            <option className="bg-[#111]" value="speed_post">Speed Post</option>
                            <option className="bg-[#111]" value="delhivery">Delhivery</option>
                            <option className="bg-[#111]" value="shadowfax">Shadowfax</option>
                            <option className="bg-[#111]" value="bluedart">Blue Dart</option>
                          </select>
                        </div>
                        <div className="space-y-2">
                          <label className="ml-1 text-[9px] font-bold uppercase tracking-widest text-white/30">
                            Tracking ID
                          </label>
                          <input
                            className="h-11 w-full rounded-xl border border-white/10 bg-white/5 px-4 text-sm uppercase text-white placeholder:text-white/20 outline-none focus:border-emerald-300/50 md:h-9 md:px-3 md:text-xs"
                            value={editForm.trackingNumber || ""}
                            placeholder="EU916101205IN"
                            onChange={(event) =>
                              setEditForm({ ...editForm, trackingNumber: event.target.value.toUpperCase() })
                            }
                          />
                        </div>
                      </div>

                      <div className="grid gap-2 sm:grid-cols-2">
                        <Button
                          type="button"
                          onClick={handleSaveTracking}
                          disabled={isUpdating}
                          className="rounded-xl bg-emerald-500 text-black hover:bg-emerald-400 md:h-9 md:text-xs"
                        >
                          {isSavingTracking && <RefreshCw className="mr-2 h-4 w-4 animate-spin" />}
                          {isSavingTracking ? "Saving tracking…" : "Save Tracking"}
                        </Button>
                        <Button
                          type="button"
                          variant="outline"
                          disabled={!editForm.trackingNumber}
                          onClick={() =>
                            copyText(
                              buildPublicTrackingUrl(
                                String(editForm.trackingNumber || "").trim().toUpperCase(),
                                window.location.origin,
                              ),
                            )
                          }
                          className="rounded-xl border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.07] md:h-9 md:text-xs"
                        >
                          <Copy className="mr-2 h-4 w-4" /> Copy Link
                        </Button>
                      </div>

                      {trackingSaveNotice && <p role="status" className={`rounded-xl border p-3 text-sm md:p-2.5 md:text-xs ${trackingSaveNotice.warning ? "border-amber-400/20 bg-amber-400/10 text-amber-200" : "border-emerald-400/20 bg-emerald-400/10 text-emerald-200"}`}>{trackingSaveNotice.text}</p>}
                      <Button type="button" variant="outline" onClick={handleSendReviewEmail} disabled={isSendingReview || isUpdating} className="w-full rounded-xl border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.07] md:h-9 md:text-xs">
                        {isSendingReview ? <RefreshCw className="mr-2 h-4 w-4 animate-spin" /> : <Star className="mr-2 h-4 w-4" />}
                        {isSendingReview ? "Preparing WhatsApp…" : "Ask for review on WhatsApp"}
                      </Button>
                      {selectedOrder.trackingNumber && (
                        <div className="grid gap-2 sm:grid-cols-2">
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => window.open(getTrackingUrl(selectedOrder), "_blank")}
                            className="rounded-xl border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.07]"
                          >
                            <ExternalLink className="mr-2 h-4 w-4" /> Open Tracking
                          </Button>
                          <Button
                            type="button"
                            variant="outline"
                            onClick={() => openWhatsAppWithMessage(selectedOrder, buildTrackingMessage(selectedOrder))}
                            className="rounded-xl border-[#25D366]/30 bg-[#25D366]/10 text-[#8ff0b0] hover:bg-[#25D366]/15"
                          >
                            <MessageCircle className="mr-2 h-4 w-4" /> Send Update
                          </Button>
                        </div>
                      )}
                    </div>

                    {getPaymentTrail(selectedOrder.whatsappMessage) && (
                      <div className="space-y-4 rounded-2xl border border-emerald-400/10 bg-emerald-400/[0.03] p-4 sm:rounded-3xl sm:p-6 md:space-y-3 md:rounded-2xl md:p-4">
                        <h4 className="font-bold text-[10px] uppercase tracking-[0.2em] text-emerald-200/45">Payment Timeline</h4>
                        <pre className="max-h-56 overflow-y-auto whitespace-pre-wrap break-words rounded-2xl bg-black/25 p-4 text-[11px] leading-relaxed text-white/65 md:max-h-48 md:p-3 md:text-[10px]">
                          {getPaymentTrail(selectedOrder.whatsappMessage)}
                        </pre>
                      </div>
                    )}
                    {selectedOrder.checkoutChannel === "razorpay" ? (
                      <div className="space-y-4 rounded-2xl border border-sky-400/15 bg-sky-400/[0.035] p-4 sm:rounded-3xl sm:p-6 md:space-y-3 md:rounded-2xl md:p-4">
                        <div className="flex items-start justify-between gap-4">
                          <div><h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-sky-200/65">Razorpay reconciliation</h4><p className="mt-1 text-xs text-white/35">Provider payment status is checked independently of the customer browser.</p></div>
                          <span className={`rounded-full border px-2.5 py-1 text-[9px] font-bold uppercase tracking-wider ${selectedOrder.paymentSyncStatus === "captured" ? "border-emerald-400/25 bg-emerald-400/10 text-emerald-200" : selectedOrder.paymentSyncStatus?.includes("mismatch") || selectedOrder.paymentSyncStatus === "multiple_captures" ? "border-rose-400/25 bg-rose-400/10 text-rose-200" : "border-amber-400/20 bg-amber-400/10 text-amber-200"}`}>{selectedOrder.paymentSyncStatus?.replaceAll("_", " ") || "Not checked"}</span>
                        </div>
                        <div className="grid grid-cols-2 gap-2 text-xs sm:grid-cols-4">
                          <div className="rounded-xl bg-black/20 p-3 md:p-2.5"><p className="text-[8px] uppercase tracking-wider text-white/25">Captured</p><p className="mt-1 font-semibold text-white">{selectedOrder.capturedPaymentAmount ? formatINR(Number(selectedOrder.capturedPaymentAmount)) : "—"}</p></div>
                          <div className="rounded-xl bg-black/20 p-3 md:p-2.5"><p className="text-[8px] uppercase tracking-wider text-white/25">Attempts</p><p className="mt-1 font-semibold text-white">{selectedOrder.paymentAttemptCount ?? "—"}</p></div>
                          <div className="rounded-xl bg-black/20 p-3 md:p-2.5"><p className="text-[8px] uppercase tracking-wider text-white/25">Order ID</p><p className="mt-1 truncate font-mono text-[10px] text-white/65">{selectedOrder.razorpayOrderId || "—"}</p></div>
                          <div className="rounded-xl bg-black/20 p-3 md:p-2.5"><p className="text-[8px] uppercase tracking-wider text-white/25">Payment ID</p><p className="mt-1 truncate font-mono text-[10px] text-white/65">{selectedOrder.razorpayPaymentId || "—"}</p></div>
                        </div>
                        <Button type="button" variant="outline" disabled={isUpdating} onClick={() => void handleReconcilePayment(selectedOrder.id)} className="h-11 w-full rounded-xl border-sky-300/25 bg-sky-300/[0.07] text-[10px] font-bold uppercase tracking-[0.13em] text-sky-100 hover:bg-sky-300/[0.13] md:h-9">
                          <RefreshCw className={`mr-2 h-4 w-4 ${isUpdating ? "animate-spin" : ""}`} /> Check Razorpay payment
                        </Button>
                        {selectedOrder.paymentReconciledAt ? <p className="text-center text-[9px] text-white/25">Last checked {format(new Date(selectedOrder.paymentReconciledAt), "dd MMM, h:mm a")}</p> : null}
                      </div>
                    ) : null}
                  </>
                )}

                {(() => {
                  const priceBreakdown = getOrderPriceBreakdown(selectedOrder);
                  const discountLabel = selectedOrder.appliedCouponCode
                    ? `Discount / offer (${selectedOrder.appliedCouponCode})`
                    : "Discount / offer adjustment";

                  return (
                    <div className="space-y-5 rounded-2xl border border-white/[0.07] bg-[linear-gradient(145deg,rgba(197,169,255,.055),rgba(255,255,255,.018))] p-4 shadow-[inset_0_1px_rgba(255,255,255,.03)] sm:p-6 md:space-y-4 md:rounded-2xl md:p-4">
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex items-center gap-3">
                          <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#c5a9ff]/20 bg-[#c5a9ff]/10 text-[#d8c8ff] md:h-9 md:w-9"><ShoppingCart className="h-4 w-4" /></span>
                          <div>
                          <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d7c5ff]/75">Order items</h4>
                          </div>
                        </div>
                        {selectedOrder.appliedCouponCode ? (
                          <span className="rounded-full border border-[#c5a9ff]/20 bg-[#c5a9ff]/10 px-3 py-1.5 text-[9px] font-bold uppercase tracking-[0.14em] text-[#ddceff]">
                            {selectedOrder.appliedCouponCode}
                          </span>
                        ) : null}
                      </div>

                      <div className="space-y-3 md:space-y-2">
                        {priceBreakdown.items.length > 0 ? (
                          priceBreakdown.items.map((item, i) => (
                            <div key={`${item.id}-${i}`} className="relative rounded-2xl border border-white/[0.065] bg-black/20 p-4 md:rounded-xl md:p-3">
                              <div>
                              <div className="min-w-0 w-full">
                                {!item.sampleSelections?.length && !item.kitSelections?.length && !item.isGift ? (
                                  <div className="grid grid-cols-[72px_minmax(0,1fr)] items-center gap-3 sm:grid-cols-[82px_minmax(0,1fr)] sm:gap-4 md:grid-cols-[64px_minmax(0,1fr)] md:gap-3">
                                    <button type="button" disabled={!item.image && !productOptions.find((product) => product.id === item.id)?.images?.[0]} onClick={() => { const url = item.image || productOptions.find((product) => product.id === item.id)?.images?.[0]; if (url) setPreviewImage({ url, name: item.name }); }} className="group/image relative h-[72px] w-[72px] overflow-hidden rounded-xl border border-[#c5a9ff]/15 bg-[#c5a9ff]/[0.055] shadow-[inset_0_1px_rgba(255,255,255,.04)] transition hover:border-[#c5a9ff]/45 hover:shadow-[0_0_20px_rgba(197,169,255,.12)] disabled:cursor-default sm:h-[82px] sm:w-[82px] md:h-16 md:w-16" aria-label={`View larger image of ${item.name}`}>
                                      {item.image || productOptions.find((product) => product.id === item.id)?.images?.[0] ? /* eslint-disable-next-line @next/next/no-img-element */ <img src={withCloudinaryTransforms(item.image || productOptions.find((product) => product.id === item.id)!.images[0])} alt={item.name} loading="lazy" className="h-full w-full object-cover transition duration-300 group-hover/image:scale-105" /> : <div className="flex h-full w-full items-center justify-center text-[9px] font-bold uppercase tracking-wider text-[#d8c8ff]/35">No image</div>}
                                      {(item.image || productOptions.find((product) => product.id === item.id)?.images?.[0]) ? <span className="absolute inset-x-1.5 bottom-1.5 rounded-md bg-black/65 px-1 py-0.5 text-[7px] font-bold uppercase tracking-wider text-white/70 opacity-0 backdrop-blur-sm transition group-hover/image:opacity-100">View</span> : null}
                                    </button>
                                    <div className="min-w-0">
                                      <div className="flex items-start justify-between gap-3"><p className="min-w-0 text-sm font-semibold leading-5 text-white sm:text-base md:text-sm">{item.name}</p><p className="shrink-0 text-sm font-semibold text-[#e3d8ff] md:text-xs">{formatINR(getOrderItemLineTotal(item))}</p></div>
                                      {item.inspiration ? <p className="mt-1 line-clamp-2 text-[10px] leading-4 text-[#c5a9ff]/50">Inspired by {item.inspiration}</p> : null}
                                      <div className="mt-2 flex flex-wrap gap-1.5"><span className="rounded-md border border-white/[0.07] bg-white/[0.035] px-2 py-1 text-[9px] font-semibold text-white/35">Qty {getOrderItemQuantity(item)}</span>{item.size ? <span className="rounded-md border border-white/[0.07] bg-white/[0.035] px-2 py-1 text-[9px] font-semibold text-white/35">{item.size}</span> : null}</div>
                                    </div>
                                  </div>
                                ) : <>
                                <div className="flex flex-wrap items-center gap-2">
                                  <p className="pr-20 text-sm font-semibold leading-5 text-white">{item.isGift ? `Gift ${i + 1}` : item.name}</p>
                                  {item.isGift ? (
                                    <span className="rounded bg-emerald-400/10 px-1.5 py-0.5 text-[9px] font-bold uppercase tracking-widest text-emerald-200">
                                      Free
                                    </span>
                                  ) : null}
                                </div>
                                <p className="mt-1 text-[11px] text-white/30">
                                  Qty {getOrderItemQuantity(item)}
                                  {item.size ? ` · ${item.size}` : ""}
                                  {!item.isGift ? ` · ${formatINR(toOrderMoney(item.price))} each` : ""}
                                </p>
                                </>}
                                {item.sampleSelections?.length ? (
                                  <div className="mt-4 overflow-hidden rounded-2xl border border-[#c5a9ff]/15 bg-[linear-gradient(145deg,rgba(197,169,255,.065),rgba(0,0,0,.12))] shadow-[inset_0_1px_rgba(255,255,255,.035)]">
                                    {[...item.sampleSelections].sort((a, b) => a.name.localeCompare(b.name, "en", { sensitivity: "base", numeric: true })).map((selection, selectionIndex) => (
                                      <label key={`${selection.id}-${selectionIndex}`} className="group flex min-h-11 cursor-pointer items-center gap-3 border-b border-white/[0.055] px-3.5 py-2.5 transition hover:bg-[#c5a9ff]/[0.065] last:border-b-0">
                                        <input type="checkbox" className="peer sr-only" aria-label={`Mark ${selection.name} as packed`} />
                                        <span className="relative flex h-5 w-5 shrink-0 items-center justify-center rounded-md border border-white/20 bg-black/25 text-[12px] font-bold text-white opacity-80 transition after:content-['✓'] after:scale-75 after:opacity-0 after:transition peer-checked:border-[#b99cff] peer-checked:bg-[#a786ee] peer-checked:shadow-[0_0_14px_rgba(185,156,255,.35)] peer-checked:after:scale-100 peer-checked:after:opacity-100 group-hover:border-[#c5a9ff]/45" />
                                        <span className="flex h-6 w-6 shrink-0 items-center justify-center rounded-lg border border-[#c5a9ff]/10 bg-[#c5a9ff]/[0.07] text-[9px] font-bold text-[#d8c8ff]/55 transition peer-checked:border-emerald-300/15 peer-checked:bg-emerald-300/[0.08] peer-checked:text-emerald-200/70">{selectionIndex + 1}</span>
                                        <span className="min-w-0 flex-1 whitespace-normal break-words text-xs font-semibold leading-5 text-[#ded2fb]/80 transition peer-checked:text-white/35 peer-checked:line-through">{selection.name}</span>
                                      </label>
                                    ))}
                                  </div>
                                ) : null}
                              </div>
                              {item.sampleSelections?.length || item.kitSelections?.length || item.isGift ? <p className={`absolute right-4 top-4 ${item.isGift ? "text-sm font-semibold text-emerald-300" : "text-sm font-semibold text-[#e3d8ff]"}`}>{item.isGift ? "Free" : formatINR(getOrderItemLineTotal(item))}</p> : null}
                              </div>
                            </div>
                          ))
                        ) : (
                          <p className="text-sm text-muted-foreground">No cart snapshot saved.</p>
                        )}
                      </div>

                      <div className="space-y-2 rounded-2xl border border-white/[0.065] bg-black/20 p-4 sm:p-5 md:p-4">
                        {priceBreakdown.itemTotal > 0 && priceBreakdown.itemTotal !== priceBreakdown.subtotal ? (
                          <div className="flex justify-between text-xs text-white/40">
                            <span>Item line total</span>
                            <span>{formatINR(priceBreakdown.itemTotal)}</span>
                          </div>
                        ) : null}
                        <div className="flex justify-between text-xs text-white/40">
                          <span>Subtotal</span>
                          <span>{formatINR(priceBreakdown.subtotal)}</span>
                        </div>
                        <div className="flex justify-between text-xs text-white/40">
                          <span>Shipping Fee</span>
                          <span>{priceBreakdown.shippingFee === 0 ? "Free" : formatINR(priceBreakdown.shippingFee)}</span>
                        </div>
                        <div className="flex justify-between gap-4 text-xs">
                          <span className="text-white/40">{discountLabel}</span>
                          <span className={priceBreakdown.discount > 0 ? "font-semibold text-emerald-300" : "text-white/40"}>
                            {priceBreakdown.discount > 0 ? `-${formatINR(priceBreakdown.discount)}` : formatINR(0)}
                          </span>
                        </div>
                        <div className="mt-3 flex items-end justify-between border-t border-white/[0.08] pt-4 md:mt-2 md:pt-3">
                          <div><p className="text-[9px] font-bold uppercase tracking-[0.18em] text-white/30">Grand total</p><p className="mt-1 text-[10px] text-white/20">Final saved order value</p></div>
                          <span className="text-xl font-semibold tracking-tight text-[#e3d8ff] md:text-lg">{formatINR(priceBreakdown.grandTotal)}</span>
                        </div>
                      </div>
                    </div>
                  );
                })()}

                 {orderAudits.length ? <div className="rounded-2xl border border-[#c5a9ff]/15 bg-[linear-gradient(145deg,rgba(197,169,255,.065),rgba(255,255,255,.018))] p-5 sm:p-6 md:p-4"><div className="flex items-center gap-3"><div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#c5a9ff]/20 bg-[#c5a9ff]/10 md:h-8 md:w-8"><History className="h-4 w-4 text-[#d7c5ff]"/></div><div><h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d7c5ff]/75">Admin edit history</h4><p className="mt-1 text-xs text-white/30">A permanent record of changes to this order.</p></div></div><div className="mt-4 space-y-2 md:mt-3 md:space-y-1.5">{orderAudits.map((audit)=><div key={audit.id} className="rounded-xl border border-white/[0.06] bg-black/15 p-3.5 md:p-3"><div className="flex justify-between gap-3 text-[9px] font-bold uppercase tracking-[0.14em] text-white/28"><span>{audit.changeType.replaceAll("_"," ")}</span><span>{format(new Date(audit.createdAt), "dd MMM, h:mm a")}</span></div><p className="mt-1.5 text-xs leading-5 text-white/55">{audit.reason || "Operational update"}</p></div>)}</div></div> : null}

                 <div className="space-y-4 rounded-2xl border border-white/[0.07] bg-[linear-gradient(145deg,rgba(197,169,255,.045),rgba(255,255,255,.018))] p-5 shadow-[inset_0_1px_rgba(255,255,255,.03)] sm:p-6 md:space-y-3 md:rounded-2xl md:p-4">
                  <h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-[#d7c5ff]/75">Order management</h4>
                   <div className="grid gap-2 sm:grid-cols-2 md:gap-2">
                    {/* Confirm Order / Processing */}
                    <Button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "processing")}
                      disabled={isUpdating || selectedOrder.status === "processing"}
                       className={`h-11 w-full min-w-0 overflow-hidden whitespace-nowrap rounded-xl border px-2 text-[9px] font-bold uppercase tracking-[0.12em] transition sm:text-[10px] md:h-9 ${
                        selectedOrder.status === "processing"
                          ? "cursor-default border-[#c5a9ff]/20 bg-[#c5a9ff]/10 text-[#d7c5ff]/65"
                          : "border-[#c5a9ff]/25 bg-[#c5a9ff]/[0.07] text-[#ddceff] hover:border-[#c5a9ff]/45 hover:bg-[#c5a9ff]/[0.13]"
                      }`}
                    >
                      {selectedOrder.status === "processing" ? <span className="mr-2 h-1.5 w-1.5 rounded-full bg-[#d7c5ff] shadow-[0_0_8px_rgba(215,197,255,.8)]" /> : null}
                      {selectedOrder.status === "processing" ? "Confirmed" : "CONFIRM ORDER"}
                    </Button>

                    {/* Mark Shipped */}
                    <Button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "shipped")}
                      disabled={isUpdating || selectedOrder.status === "shipped"}
                       className={`h-11 w-full min-w-0 overflow-hidden whitespace-nowrap rounded-xl border px-2 text-[9px] font-bold uppercase tracking-[0.12em] transition sm:text-[10px] md:h-9 ${
                        selectedOrder.status === "shipped"
                          ? "cursor-default border-sky-400/20 bg-sky-400/10 text-sky-200/65"
                          : "border-sky-400/20 bg-sky-400/[0.06] text-sky-200 hover:border-sky-400/40 hover:bg-sky-400/[0.12]"
                      }`}
                    >
                      {selectedOrder.status === "shipped" ? <span className="mr-2 h-1.5 w-1.5 rounded-full bg-sky-200 shadow-[0_0_8px_rgba(186,230,253,.8)]" /> : null}
                      {selectedOrder.status === "shipped" ? "Shipped" : "MARK SHIPPED"}
                    </Button>

                    {/* Fulfill Order / Delivered */}
                    <Button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "delivered")}
                      disabled={isUpdating || selectedOrder.status === "delivered"}
                       className={`h-11 w-full min-w-0 overflow-hidden whitespace-nowrap rounded-xl border px-2 text-[9px] font-bold uppercase tracking-[0.12em] transition sm:text-[10px] md:h-9 ${
                        selectedOrder.status === "delivered"
                          ? "cursor-default border-emerald-400/20 bg-emerald-400/10 text-emerald-200/65"
                          : "border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-200 hover:border-emerald-400/40 hover:bg-emerald-400/[0.12]"
                      }`}
                    >
                      {selectedOrder.status === "delivered" ? <span className="mr-2 h-1.5 w-1.5 rounded-full bg-emerald-200 shadow-[0_0_8px_rgba(167,243,208,.8)]" /> : null}
                      {selectedOrder.status === "delivered" ? "Delivered" : "FULFILL ORDER"}
                    </Button>

                    {/* Cancel Order */}
                    <Button
                      onClick={() => handleUpdateStatus(selectedOrder.id, "cancelled")}
                      disabled={isUpdating || selectedOrder.status === "cancelled"}
                      className={`h-11 w-full min-w-0 overflow-hidden whitespace-nowrap rounded-xl border px-2 text-[9px] font-bold uppercase tracking-[0.12em] transition sm:text-[10px] ${
                        selectedOrder.status === "cancelled"
                          ? "cursor-default border-rose-400/20 bg-rose-400/10 text-rose-200/65"
                          : "border-rose-400/15 bg-rose-400/[0.035] text-rose-200/80 hover:border-rose-400/35 hover:bg-rose-400/[0.09]"
                      }`}
                    >
                      {selectedOrder.status === "cancelled" ? <span className="mr-2 h-1.5 w-1.5 rounded-full bg-rose-200 shadow-[0_0_8px_rgba(254,205,211,.8)]" /> : null}
                      {selectedOrder.status === "cancelled" ? "Cancelled" : "CANCEL ORDER"}
                    </Button>

                    <Button
                      type="button"
                      onClick={() => handleUpdateStatus(selectedOrder.id, "packed")}
                      disabled={isUpdating || selectedOrder.status === "packed"}
                       className={`h-11 w-full min-w-0 overflow-hidden whitespace-nowrap rounded-xl border px-2 text-[9px] font-bold uppercase tracking-[0.12em] transition sm:text-[10px] md:h-9 ${selectedOrder.status === "packed" ? "cursor-default border-violet-400/20 bg-violet-400/10 text-violet-200/65" : "border-violet-400/20 bg-violet-400/[0.055] text-violet-200 hover:border-violet-400/40 hover:bg-violet-400/[0.12]"}`}
                    >
                      {selectedOrder.status === "packed" ? <span className="mr-2 h-1.5 w-1.5 rounded-full bg-violet-200 shadow-[0_0_8px_rgba(221,214,254,.8)]" /> : null}
                      {selectedOrder.status === "packed" ? "Packed" : "MARK PACKED"}
                    </Button>

                    <Button
                      type="button"
                      onClick={handleRemoveOrder}
                      disabled={isUpdating}
                      variant="outline"
                       className="h-11 w-full min-w-0 overflow-hidden whitespace-nowrap rounded-xl border-rose-400/20 bg-transparent px-2 text-[9px] font-bold uppercase tracking-[0.12em] text-rose-200/70 hover:border-rose-400/40 hover:bg-rose-400/[0.07] hover:text-rose-100 sm:text-[10px] md:h-9"
                    >
                      REMOVE TEST ORDER
                    </Button>
                  </div>
                  {previousOrderStatus ? (
                    <Button
                      type="button"
                      variant="outline"
                      disabled={isUpdating}
                      onClick={() => {
                        const currentLabel = selectedOrder.status.replaceAll("_", " ");
                        const previousLabel = previousOrderStatus.replaceAll("_", " ");
                        if (!window.confirm(`Revert this order from ${currentLabel} back to ${previousLabel}?`)) return;
                        void handleUpdateStatus(selectedOrder.id, previousOrderStatus, `Reverted accidental status change from ${selectedOrder.status} to ${previousOrderStatus}`);
                      }}
                       className="h-11 w-full rounded-xl border-amber-300/25 bg-amber-300/[0.06] text-[9px] font-bold uppercase tracking-[0.12em] text-amber-100 hover:border-amber-300/45 hover:bg-amber-300/[0.12] sm:text-[10px] md:h-9"
                    >
                      <Undo2 className="mr-2 h-4 w-4" /> Revert to {previousOrderStatus.replaceAll("_", " ")}
                    </Button>
                  ) : null}
                </div>

                 <div className="space-y-4 rounded-2xl border border-white/[0.07] bg-white/[0.025] p-5 sm:p-6 md:space-y-3 md:rounded-2xl md:p-4">
                  <CheckoutActivityTimeline sessionId={selectedOrder.sessionId} />
                  <div><h4 className="text-[10px] font-bold uppercase tracking-[0.2em] text-white/45">Customer updates</h4><p className="mt-1 text-xs text-white/30">Copy a ready-to-send update for this customer.</p></div>
                  <div className="grid gap-2 sm:grid-cols-2">
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => copyText(buildOrderSuccessMessage(selectedOrder))}
                       className="rounded-xl border-emerald-400/20 bg-emerald-400/[0.06] text-emerald-100 hover:bg-emerald-400/[0.1] md:h-9 md:text-xs"
                    >
                      <Copy className="mr-2 h-4 w-4" /> Order Success
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => copyText(buildPackedMessage(selectedOrder))}
                       className="rounded-xl border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.07] md:h-9 md:text-xs"
                    >
                      <Copy className="mr-2 h-4 w-4" /> Packed
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => copyText(buildTrackingMessage(selectedOrder))}
                       className="rounded-xl border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.07] md:h-9 md:text-xs"
                    >
                      <Copy className="mr-2 h-4 w-4" /> Shipped
                    </Button>
                    <Button
                      type="button"
                      variant="outline"
                      onClick={() => copyText(buildDeliveredMessage(selectedOrder))}
                       className="rounded-xl border-white/10 bg-white/[0.03] text-white hover:bg-white/[0.07] md:h-9 md:text-xs"
                    >
                      <Copy className="mr-2 h-4 w-4" /> Delivered
                    </Button>
                  </div>
                </div>

                {selectedOrder.phone && (
                   <Button onClick={() => openWhatsApp(selectedOrder)} className="h-13 w-full rounded-2xl border border-emerald-300/20 bg-[linear-gradient(135deg,#25D366,#17a653)] font-semibold text-white shadow-[0_14px_32px_rgba(37,211,102,.16)] hover:brightness-105 md:h-10 md:text-sm">
                     <MessageCircle className="mr-2 h-5 w-5 md:h-4 md:w-4" /> Message via WhatsApp
                  </Button>
                )}
              </div>
            </>
          )}
        </SheetContent>
      </Sheet>
      {previewImage ? createPortal(
        <div role="dialog" aria-modal="true" aria-label={`${previewImage.name} image preview`} className="pointer-events-auto fixed inset-0 z-[200] flex items-center justify-center bg-black/90 p-4 backdrop-blur-md" onClick={() => setPreviewImage(null)}>
          <div className="relative w-full max-w-3xl" onClick={(event) => event.stopPropagation()}>
            <div className="relative aspect-square max-h-[82vh] w-full overflow-hidden rounded-3xl border border-white/15 bg-[#111113] shadow-[0_30px_100px_rgba(0,0,0,.7)]">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={withCloudinaryTransforms(previewImage.url)} alt={previewImage.name} className="h-full w-full object-contain" />
            </div>
            <div className="mt-3 flex items-center justify-between gap-4 rounded-2xl border border-white/10 bg-[#19191c] px-4 py-3">
              <p className="truncate text-sm font-semibold text-white">{previewImage.name}</p>
              <button type="button" onClick={() => setPreviewImage(null)} className="shrink-0 rounded-xl border border-white/15 bg-white/[0.06] px-4 py-2 text-xs font-bold uppercase tracking-wider text-white transition hover:bg-white/[0.12]">Close</button>
            </div>
          </div>
        </div>,
        document.body,
      ) : null}
      </div>
    </div>
  );
}
