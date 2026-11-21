"use client";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { normalizeIndianMobile } from "@/lib/phone";
import Image from "next/image";
import { OrderProductPicker } from "./OrderProductPicker";
import { DISCOVERY_SET_IMAGES, DISCOVERY_SET_PRICE, isDiscoverySetProductId } from "@/lib/discovery-set";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import type { Product, Order } from "@/db/schema";
import { MANUAL_LINK_CHANNEL, manualOrderAmounts, readManualPayment } from "@/lib/manual-order";
import {isExternallySettled,readExternalReceipt} from '@/lib/external-order-payment';
import { buildRepeatOrder, customerIdentity, latestCustomerContact, type CustomerContact, type CustomerSearchRow, type RepeatOrderSource } from '@/lib/admin-customer-records';

const money = (minor: number) => `₹${(minor / 100).toFixed(2)}`;
export function ManualPaymentPanel({ order, onUpdate, generating = false }: { order: Order; onUpdate?: (order: Order) => void; generating?: boolean }) {
  const [busy, setBusy] = useState(false);
  const router = useRouter();
  if (order.checkoutChannel !== MANUAL_LINK_CHANNEL) return null;
  const payment = readManualPayment(order.whatsappMessage);
  if (!payment) return null;
  if(isExternallySettled(order)){const receipt=readExternalReceipt(order.externalPaymentReceipt);return <div className="rounded-xl border border-emerald-400/25 bg-emerald-400/5 p-4"><h3 className="font-semibold">Confirmed · Fully paid</h3><p className="mt-2 text-sm">Total {money(payment.totalMinor)} · COD ₹0.00</p><p className="mt-1 text-xs text-muted-foreground">Payment received outside the website · {receipt?.reference}</p></div>;}
  async function act(action: string) {
    setBusy(true);
    try {
      const response = await fetch(`/api/admin/orders/${encodeURIComponent(order.id)}/${action}`, { method: "POST" });
      const data = await response.json(); if (!response.ok) throw new Error(data.error || "Request failed");
      onUpdate?.(data.order); router.refresh(); toast.success(action === "payment-link" ? "Payment link recovered" : `Payment checked: ${data.syncStatus}`);
    } catch (error) { toast.error(error instanceof Error ? error.message : "Request failed"); }
    finally { setBusy(false); }
  }
  async function copy(text: string) { try { await navigator.clipboard.writeText(text); toast.success("Copied"); } catch { toast.error("Could not copy. Select and copy the link below."); } }
  const received = Math.round(Number(order.capturedPaymentAmount || 0) * 100) >= payment.advanceMinor;
  return <div className="space-y-3 rounded-xl border border-purple-400/30 bg-purple-400/5 p-4">
    <h3 className="font-semibold">Manual order payment</h3>
    <p className="text-sm">Total {money(payment.totalMinor)} · Pay online {money(payment.advanceMinor)} · COD balance {money(payment.codMinor)}</p>
    <p className="text-sm">{/refund|dispute/.test(order.status) ? `Payment requires review: ${order.status}` : received ? "Online payment received" : "Awaiting online payment"} · {order.paymentSyncStatus}</p>
    {payment.codMinor > 0 && <p className="text-xs text-muted-foreground">Set the courier COD collection amount to {money(payment.codMinor)} when booking the shipment. Delivery status does not confirm COD settlement.</p>}
    {payment.url && <a className="block break-all text-sm underline" href={payment.url} target="_blank" rel="noreferrer">{payment.url}</a>}
    <div className="flex flex-wrap gap-2">
      {payment.url && order.status !== "cancelled" && <><button type="button" className="rounded border px-3 py-2 text-sm" onClick={() => copy(payment.url!)}>Copy payment link</button><button type="button" className="rounded border px-3 py-2 text-sm" onClick={() => copy(`Hi ${order.fullName}, your HUME order ${order.orderNumber} totals ${money(payment.totalMinor)}. Please pay ${money(payment.advanceMinor)} here: ${payment.url}${payment.codMinor ? `\nRemaining ${money(payment.codMinor)} is payable on delivery.` : ""}`)}>Copy customer message</button></>}
      <button type="button" disabled={busy || generating || order.status === "cancelled"} className="rounded border px-3 py-2 text-sm disabled:opacity-40" onClick={() => act(payment.linkId ? "reconcile-payment" : "payment-link")}>{generating ? "Generating link…" : busy ? "Checking…" : payment.linkId ? "Check Razorpay payment" : "Generate / recover link"}</button>
    </div>
  </div>;
}

const inputClass = "mt-1 w-full rounded-lg border border-white/15 bg-black/20 px-3 py-2 text-base sm:text-sm";
const sectionClass = "min-w-0 space-y-3 rounded-xl border border-white/10 p-4";
const paymentOptions = [
  { value: "full", title: "Full online payment", detail: "Customer pays the full amount by link.", action: "Create order & copy payment link" },
  { value: "partial_cod", title: "20% advance + 80% COD", detail: "Customer pays the advance by link. Courier collects the rest.", action: "Create order & copy advance link" },
  { value: "already_paid", title: "Already paid", detail: "Record a payment you received outside the website.", action: "Record payment & create order" },
] as const;
type PaymentMode = typeof paymentOptions[number]["value"];
type OrderItem = { id: string; quantity: number; sampleSelections?: string[] };
const customerFields = [
  { name: "fullName", label: "Customer name", autoComplete: "shipping name", minLength: 2, maxLength: 255 },
  { name: "phone", label: "Mobile number", type: "tel", autoComplete: "shipping tel", placeholder: "+91 or 10-digit mobile number" },
  { name: "addressLine1", label: "Street address", autoComplete: "shipping address-line1", minLength: 5, maxLength: 1000 },
  { name: "pincode", label: "Pincode", autoComplete: "shipping postal-code", inputMode: "numeric", pattern: "[1-9][0-9]{5}", maxLength: 6 },
  { name: "city", label: "City", autoComplete: "shipping address-level2", minLength: 2, maxLength: 255 },
  { name: "state", label: "State", autoComplete: "shipping address-level1", minLength: 2, maxLength: 255 },
] as const;
const discountReasons = ["Promised price", "Repeat customer", "Promotion", "Service recovery"];

function OrderCustomerLookup({ onSelect }: { onSelect: (contact: CustomerContact) => void }) {
  const [query, setQuery] = useState("");
  const [search, setSearch] = useState<{ query: string; contacts: CustomerContact[]; error?: string }>();
  const term = query.trim();

  useEffect(() => {
    if (term.length < 2) return;
    const controller = new AbortController();
    const timer = window.setTimeout(async () => {
      try {
        const response = await fetch(`/api/admin/customers/search?q=${encodeURIComponent(term)}`, {
          signal: AbortSignal.any([controller.signal, AbortSignal.timeout(12000)]), cache: "no-store",
        });
        if (!response.ok) throw new Error("Customer lookup is unavailable. You can still enter the details below.");
        const { rows }: { rows: CustomerSearchRow[] } = await response.json();
        const groups = new Map<string, CustomerSearchRow[]>();
        for (const row of rows) {
          const key = customerIdentity(row) ?? `${row.source}:${row.id}`;
          const group = groups.get(key);
          if (group) group.push(row);
          else groups.set(key, [row]);
        }
        const contacts = [...groups.values()].slice(0, 6).flatMap(group => {
          const contact = latestCustomerContact(group);
          return contact ? [contact] : [];
        });
        if (!controller.signal.aborted) setSearch({ query: term, contacts });
      } catch {
        if (!controller.signal.aborted) setSearch({ query: term, contacts: [], error: "Customer lookup is unavailable. Enter the details below or try another search." });
      }
    }, 300);
    return () => { window.clearTimeout(timer); controller.abort(); };
  }, [term]);

  const current = search?.query === term ? search : undefined;
  return <details className="rounded-lg border border-white/10 p-3">
    <summary className="cursor-pointer text-sm font-medium">Find an existing customer</summary>
    <label className="mt-2 block text-sm">Search by name, phone or email
      <input type="search" maxLength={120} value={query} onChange={event => setQuery(event.target.value)}
        onKeyDown={event => { if (event.key === "Enter") event.preventDefault(); }} className={inputClass} />
    </label>
    {term.length >= 2 && <div className="mt-2 space-y-1.5">
      {!current?.contacts.length && <p role="status" className="text-sm text-white/65">{current?.error ?? (current ? "No matching customers." : "Searching…")}</p>}
      {current?.contacts.map((contact, index) => <button key={index} type="button" className="block w-full rounded-lg border border-white/10 px-3 py-2 text-left text-sm hover:bg-white/10" onClick={() => {
        onSelect(contact);
        setQuery("");
        setSearch(undefined);
      }}>
        <span className="block font-medium">{contact.fullName || "Customer"}</span>
        <span className="block text-xs text-white/65">{[contact.phone || contact.email, contact.city, contact.pincode].filter(Boolean).join(" · ")}</span>
      </button>)}
    </div>}
  </details>;
}

export function ManualOrderCreator({ products, initialOrder, customer, repeatOf, onBusyChange }: {
  products: Product[]; initialOrder?: RepeatOrderSource; customer?: CustomerContact; repeatOf?: string; onBusyChange?: (busy: boolean) => void;
}) {
  const [open, setOpen] = useState(Boolean(initialOrder || customer));
  const [busy, setBusy] = useState(false);
  const [result, setResult] = useState<Order | null>(null);
  const pendingRequest = useRef<Record<string, unknown> | null>(null);
  const submitting = useRef(false);
  const [error, setError] = useState("");
  const [stage, setStage] = useState("");
  const [repeat] = useState(() => initialOrder ? buildRepeatOrder(initialOrder, products) : null);
  const [fresh, setFresh] = useState(false);
  const [contact, setContact] = useState<Partial<CustomerContact>>(initialOrder ?? customer ?? {});
  const [items, setItems] = useState<OrderItem[]>(repeat?.items ?? []);
  const [mode, setMode] = useState<PaymentMode>("full");
  const [shipping, setShipping] = useState("");
  const [discount, setDiscount] = useState("");
  const [discountReason, setDiscountReason] = useState("");
  const [receiptMethod, setReceiptMethod] = useState("");
  const [itemError, setItemError] = useState("");
  const router = useRouter();
  useEffect(() => { onBusyChange?.(busy); }, [busy, onBusyChange]);

  const available = products.filter(product => product.priceCurrency === "INR");
  const priceFor = (id: string) => isDiscoverySetProductId(id) ? DISCOVERY_SET_PRICE : Number(available.find(product => product.id === id)?.price || 0);
  const subtotal = items.reduce((sum, item) => sum + Math.round(priceFor(item.id) * 100) * item.quantity, 0);
  let amounts: ReturnType<typeof manualOrderAmounts> | undefined;
  let amountError = "";
  if (items.length) {
    try {
      amounts = manualOrderAmounts(subtotal, Number(shipping), Number(discount), mode);
    } catch (cause) {
      amountError = cause instanceof Error ? cause.message : "Check the order total.";
    }
  }
  const selectedPayment = paymentOptions.find(option => option.value === mode)!;
  const alreadyPaid = mode === "already_paid";
  const recovering = Boolean(pendingRequest.current);

  function addProduct(product: Product, samples: Product[]) {
    const previous = items.find(item => item.id === product.id);
    const selected = samples.map(sample => sample.id);
    if (previous && isDiscoverySetProductId(product.id) &&
        (previous.sampleSelections?.length !== selected.length || !selected.every(id => previous.sampleSelections?.includes(id)))) {
      setItemError("This order already has a Discovery Set with different samples. Increase its quantity to repeat that selection, or remove it before adding a different one.");
      return false;
    }
    if (previous && previous.quantity >= 20) {
      setItemError("Each product is limited to 20 units per order.");
      return false;
    }
    setItemError("");
    setItems(current => previous
      ? current.map(item => item.id === product.id ? { ...item, quantity: item.quantity + 1 } : item)
      : [...current, { id: product.id, quantity: 1, ...(selected.length ? { sampleSelections: selected } : {}) }]);
    return true;
  }

  function startAnotherOrder() {
    pendingRequest.current = null;
    setResult(null);
    setError("");
    setItemError("");
    setContact({});
    setItems([]);
    setShipping("");
    setDiscount("");
    setDiscountReason("");
    setMode("full");
    setReceiptMethod("");
    setFresh(true);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (submitting.current || (!recovering && !amounts)) return;
    const form = Object.fromEntries(new FormData(event.currentTarget));
    delete form.paymentChoice;
    const payload = pendingRequest.current ?? {
      ...form,
      phone: normalizeIndianMobile(String(form.phone || "")),
      requestId: crypto.randomUUID(), items, shippingFee: Number(shipping), discount: Number(discount), paymentMode: mode,
      ...(repeatOf && !fresh ? { repeatOf } : {}),
    };
    pendingRequest.current = payload;
    submitting.current = true;
    setBusy(true);
    setError("");
    setStage(recovering ? "Recovering order…" : "Saving order…");
    try {
      const response = await fetch("/api/admin/orders/manual?saveOnly=1", {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload), signal: AbortSignal.timeout(30000),
      });
      const data = await response.json();
      if (!response.ok) {
        if (response.status === 400) pendingRequest.current = null;
        throw new Error(data.error || "Could not create order");
      }
      setResult(data.order);
      if (isExternallySettled(data.order)) {
        toast.success("Confirmed, fully paid order created");
      } else {
        setStage("Order saved. Generating payment link…");
        try {
          const linkResponse = await fetch(`/api/admin/orders/${encodeURIComponent(data.order.id)}/payment-link`, {
            method: "POST", signal: AbortSignal.timeout(30000),
          });
          const linkData = await linkResponse.json();
          if (!linkResponse.ok) throw new Error(linkData.error || "Payment link could not be generated");
          setResult(linkData.order);
          const url = readManualPayment(linkData.order.whatsappMessage)?.url;
          try {
            if (!url) throw new Error("Missing payment link");
            await navigator.clipboard.writeText(url);
            toast.success("Payment link copied");
          } catch {
            toast.success("Order created. Use Copy payment link below.");
          }
        } catch (cause) {
          const detail = cause instanceof Error && cause.name !== "TimeoutError" ? cause.message : "Payment link is taking longer than expected.";
          setError(`Order saved. ${detail} Use Generate / recover link below.`);
        }
      }
      router.refresh();
    } catch (cause) {
      const message = cause instanceof Error && cause.name !== "TimeoutError" ? cause.message : "The request timed out. Recover the order using the saved details below.";
      setError(message);
    } finally {
      setBusy(false);
      submitting.current = false;
      setStage("");
    }
  }

  return <section className={open ? "rounded-2xl border border-white/15 bg-white/5 p-3 sm:p-5" : ""}>
    <button type="button" disabled={busy || recovering && !result} aria-expanded={open} onClick={() => setOpen(!open)}
      className="inline-flex items-center gap-2 rounded-lg border border-purple-300/25 bg-purple-300/10 px-3 py-2 text-sm font-semibold text-purple-100">
      {open ? "−" : "+"} Create customer order
    </button>
    {open && error && <p role="alert" className="mt-4 rounded-xl border border-amber-300/25 bg-amber-300/10 p-3 text-sm text-amber-100">{error}</p>}
    {open && stage && <p role="status" className="mt-3 text-sm text-purple-200">{stage}</p>}
    {open && (result ? <div className="mt-4 space-y-4">
      <p>Order created <strong>{result.orderNumber}</strong> · {result.fullName}</p>
      <ManualPaymentPanel order={result} onUpdate={setResult} generating={busy} />
      <button type="button" className="rounded border px-3 py-2 text-sm" disabled={busy} onClick={startAnotherOrder}>Create another order</button>
    </div> : <form onSubmit={submit} onInvalidCapture={event => {
      const details = (event.target as HTMLElement).closest("details");
      if (details) details.open = true;
    }} className="mt-4 space-y-4">
      {repeat && !fresh && <div role="status" className="rounded-xl border border-purple-300/20 bg-purple-300/5 p-3 text-sm text-purple-100">
        <p>New order at current prices. Review items and delivery details.</p>
        {repeat.notices.map((notice, index) => <p key={index} className="mt-2 text-amber-200">{notice}</p>)}
      </div>}
      <fieldset disabled={busy || recovering} className="min-w-0 space-y-4 disabled:opacity-60">
        <fieldset className={sectionClass}>
          <legend className="px-1 font-semibold">Payment</legend>
          <div className="grid gap-2 sm:grid-cols-3">{paymentOptions.map(option => <label key={option.value} className={`flex cursor-pointer items-start gap-2 rounded-lg border p-3 ${mode === option.value ? "border-purple-300 bg-purple-300/10" : "border-white/15"}`}>
            <input type="radio" name="paymentChoice" value={option.value} checked={mode === option.value}
              onChange={() => { setMode(option.value); setReceiptMethod(""); }} className="mt-1 accent-purple-300" />
            <span><span className="block text-sm font-semibold">{option.title}</span><span className="mt-1 block text-xs text-white/65">{option.detail}</span></span>
          </label>)}</div>
        </fieldset>
        <fieldset className={sectionClass}>
          <legend className="px-1 font-semibold">Customer & delivery</legend>
          <OrderCustomerLookup onSelect={setContact} />
          <div className="grid gap-3 sm:grid-cols-2">{customerFields.map(({ label, name, ...field }) => <label key={name} className="block text-sm">
            {label}
            <input {...field} name={name} className={inputClass} value={contact[name] ?? ""} required
              onChange={event => setContact(previous => ({ ...previous, [name]: event.target.value }))} />
          </label>)}</div>
          <details className="rounded-lg border border-white/10 p-3">
            <summary className="cursor-pointer text-sm">Add optional details{contact.email || contact.addressLine2 ? " · filled" : ""}</summary>
            <div className="mt-3 grid gap-3 sm:grid-cols-2">
              <label className="text-sm">Email<input name="email" type="email" autoComplete="email" value={contact.email ?? ""} onChange={event => setContact(previous => ({ ...previous, email: event.target.value }))} className={inputClass} /></label>
              <label className="text-sm">Apartment or landmark<input name="addressLine2" autoComplete="shipping address-line2" maxLength={1000} value={contact.addressLine2 ?? ""} onChange={event => setContact(previous => ({ ...previous, addressLine2: event.target.value }))} className={inputClass} /></label>
            </div>
          </details>
        </fieldset>
        <fieldset className={sectionClass}>
          <legend className="px-1 font-semibold">Products</legend>
          {items.map((item, index) => {
            const product = available.find(row => row.id === item.id);
            const discovery = isDiscoverySetProductId(item.id);
            const image = discovery ? DISCOVERY_SET_IMAGES[0] : product?.images?.[0];
            return <div key={item.id} className="flex items-center gap-2 rounded-lg border border-white/10 p-2 sm:gap-3">
              <span className="relative h-11 w-11 shrink-0 overflow-hidden rounded bg-white/5">{image && <Image src={image} alt="" fill unoptimized sizes="44px" className="object-cover" />}</span>
              <div className="min-w-0 flex-1">
                <p className="break-words text-sm font-medium">{product?.name ?? "Unavailable product"}</p>
                <p className="text-xs text-white/65">{money(Math.round(priceFor(item.id) * 100))} each{discovery ? " · Same samples for each unit" : ""}</p>
                {item.sampleSelections?.length ? <details className="mt-1 text-xs text-white/65"><summary className="cursor-pointer">View selected samples</summary>
                  <p className="mt-1">{item.sampleSelections.map(id => products.find(row => row.id === id)?.name).filter(Boolean).join(", ")}</p>
                </details> : null}
              </div>
              <input aria-label={`Quantity for ${product?.name ?? "product"}`} type="number" min="1" max="20" step="1" required value={item.quantity || ""}
                className="w-14 shrink-0 rounded-lg border border-white/15 bg-black/20 px-2 py-2 text-base"
                onChange={event => setItems(current => current.map((row, i) => i === index ? { ...row, quantity: Number(event.target.value) } : row))} />
              <button type="button" aria-label={`Remove ${product?.name ?? "product"}`} onClick={() => {
                setItems(current => current.filter((_, i) => i !== index));
                setItemError("");
              }} className="shrink-0 px-2 py-2 text-rose-200">×</button>
            </div>;
          })}
          {items.length < 20 && <OrderProductPicker products={available} onAdd={addProduct} />}
          {itemError && <p role="alert" className="text-sm text-amber-200">{itemError}</p>}
        </fieldset>
        <details className="rounded-xl border border-white/10 p-4">
          <summary className="cursor-pointer text-sm font-medium">Adjustments{Number(shipping) || Number(discount) ? " · applied" : ""}</summary>
          <div className="mt-3 grid gap-3 sm:grid-cols-2">
            <label className="text-sm">Shipping fee (₹)<input className={inputClass} type="number" min="0" max="10000" step="0.01" placeholder="0" value={shipping} onChange={event => setShipping(event.target.value)} /></label>
            <label className="text-sm">Discount (₹)<input className={inputClass} type="number" min="0" max="100000" step="0.01" placeholder="0" value={discount} onChange={event => setDiscount(event.target.value)} /></label>
            {Number(discount) > 0 && <>
              <label className="text-sm">Discount reason<select name={discountReason === "other" ? undefined : "adjustmentReason"} className={inputClass} required value={discountReason} onChange={event => setDiscountReason(event.target.value)}>
                <option value="">Choose a reason</option>
                {discountReasons.map(reason => <option key={reason}>{reason}</option>)}
                <option value="other">Other</option>
              </select></label>
              {discountReason === "other" && <label className="text-sm">Enter discount reason<input name="adjustmentReason" required maxLength={500} className={inputClass} /></label>}
            </>}
          </div>
        </details>
        <details className="rounded-xl border border-white/10 p-4">
          <summary className="cursor-pointer text-sm font-medium">Add note</summary>
          <label className="mt-3 block text-sm">Order notes<textarea name="notes" rows={2} maxLength={2000} className={inputClass} /></label>
        </details>
        <fieldset className={sectionClass}>
          <legend className="px-1 font-semibold">Order summary</legend>
          {amounts ? <dl className="space-y-1.5 text-sm">
            <div className="flex justify-between gap-3"><dt>Item subtotal</dt><dd>{money(subtotal)}</dd></div>
            {amounts.shippingMinor > 0 && <div className="flex justify-between gap-3"><dt>Shipping</dt><dd>{money(amounts.shippingMinor)}</dd></div>}
            {amounts.discountMinor > 0 && <div className="flex justify-between gap-3"><dt>Discount</dt><dd>−{money(amounts.discountMinor)}</dd></div>}
            <div className="flex justify-between gap-3 border-t border-white/10 pt-2 text-base font-semibold"><dt>Order total</dt><dd>{money(amounts.totalMinor)}</dd></div>
            {!alreadyPaid && <div className="flex justify-between gap-3"><dt>Pay now</dt><dd>{money(amounts.advanceMinor)}</dd></div>}
            {mode === "partial_cod" && <div className="flex justify-between gap-3"><dt>Collect on delivery</dt><dd>{money(amounts.codMinor)}</dd></div>}
          </dl> : <p role={amountError ? "alert" : undefined} className={amountError ? "text-sm text-amber-200" : "text-sm text-white/65"}>{amountError || "Add a product to see the total."}</p>}
          {alreadyPaid ? <div className="space-y-3 border-t border-white/10 pt-3">
            <label className="block text-sm">Payment received through<select name="receiptMethod" className={inputClass} value={receiptMethod} required onChange={event => setReceiptMethod(event.target.value)}>
              <option value="">Choose payment method</option>
              <option value="upi_qr">UPI / QR</option>
              <option value="bank_transfer">Bank transfer</option>
              <option value="cash">Cash</option>
            </select></label>
            {receiptMethod && <label key={receiptMethod} className="block text-sm">
              {receiptMethod === "cash" ? "Cash receipt note (optional)" : "Transaction reference"}
              <input name="receiptReference" required={receiptMethod !== "cash"} minLength={3} maxLength={200} className={inputClass} />
            </label>}
            <label className="flex items-start gap-2 text-sm"><input key={`${amounts?.totalMinor}:${receiptMethod}`} className="mt-1 accent-purple-300" type="checkbox" required />
              <span>{amounts ? `I verified that ${money(amounts.totalMinor)} was received in full.` : "I verified that the order was paid in full."}</span>
            </label>
          </div> : <p className="text-xs text-white/65">Share the payment link with the customer after creating the order.</p>}
        </fieldset>
      </fieldset>
      {recovering && !busy && <p className="text-sm text-amber-100">Recovery uses the original order details and prevents a duplicate.</p>}
      <button disabled={busy || !recovering && !amounts} type="submit" className="w-full rounded-lg bg-purple-500 px-4 py-2.5 font-medium text-white disabled:opacity-40 sm:w-auto">
        {busy ? stage : recovering ? "Recover this order" : selectedPayment.action}
      </button>
    </form>)}
  </section>;
}
