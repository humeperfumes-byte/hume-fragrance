"use client";

import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { Check, Sparkles, Star } from "lucide-react";

type Item = { id: string; name: string; quantity: number };
type OrderReview = { orderNumber: string; customerName: string; items: Item[]; submitted: boolean };
const moments = ["First impression", "Lasting power", "Compliments", "Would wear again"];

export default function OrderReviewExperience({ preview = false }: { preview?: boolean }) {
  const search = useSearchParams();
  const token = search.get("token") || "";
  const [order, setOrder] = useState<OrderReview | null>(null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(true);
  const [overallRating, setOverallRating] = useState(0);
  const [overallContent, setOverallContent] = useState("");
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [selectedMoments, setSelectedMoments] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (preview) {
      setOrder({ orderNumber: "HF-10482", customerName: "Aarav", items: [
        { id: "sample-black-oud", name: "Black Oud Extrait · 50 ml", quantity: 1 },
        { id: "sample-santal-amber", name: "Santal Amber · 100 ml", quantity: 1 },
      ], submitted: false });
      setLoading(false);
      return;
    }
    if (!token) { setError("This review link is missing or invalid."); setLoading(false); return; }
    fetch(`/api/order-review?token=${encodeURIComponent(token)}`).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load your review.");
      setOrder(data);
    }).catch(reason => setError(reason instanceof Error ? reason.message : "Could not load your review.")).finally(() => setLoading(false));
  }, [token]);

  const ready = useMemo(() => !!order && overallRating > 0 && overallContent.trim().length >= 5 &&
    order.items.every(item => ratings[item.id] && (feedback[item.id] || "").trim().length >= 5), [order, overallRating, overallContent, ratings, feedback]);

  async function submit() {
    if (!ready || busy) return;
    if (preview) { setSent(true); return; }
    setBusy(true); setError("");
    try {
      const response = await fetch(`/api/order-review?token=${encodeURIComponent(token)}`, {
        method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ overallRating, overallContent, items: order!.items.map(item => ({ id: item.id, rating: ratings[item.id], content: [feedback[item.id], selectedMoments[item.id]?.length ? `Highlights: ${selectedMoments[item.id].join(", ")}.` : ""].filter(Boolean).join("\n\n") })) }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Your review could not be saved.");
      setSent(true);
    } catch (reason) { setError(reason instanceof Error ? reason.message : "Your review could not be saved."); }
    finally { setBusy(false); }
  }

  const stars = (value: number, setValue: (rating: number) => void, label: string) => (
    <div role="group" aria-label={label} className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map(star => <button key={star} type="button" aria-label={`${star} stars`} aria-pressed={value === star} onClick={() => setValue(star)} className="rounded-lg p-1 transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4b576]"><Star className={`h-7 w-7 ${star <= value ? "fill-[#d5b675] text-[#d5b675]" : "text-[#9c958a]"}`} /></button>)}
    </div>
  );

  return <main className="min-h-screen bg-[#f3efe7] px-4 py-8 text-[#20231f] sm:px-6 sm:py-14">
    <div className="mx-auto max-w-3xl">
      <header className="mb-8 flex items-center justify-between border-b border-[#d9d1c3] pb-5">
        <div><p className="text-[10px] font-semibold tracking-[.34em] text-[#8d754b]">HUME FRAGRANCE</p><p className="mt-1 text-[10px] tracking-[.22em] text-[#77736b]">A SCENT, REMEMBERED</p></div>
        <Sparkles className="h-5 w-5 text-[#a9874e]" />
      </header>
      {preview && <p className="mb-4 rounded-xl border border-[#d8c39a] bg-[#fffaf0] px-4 py-3 text-xs text-[#725c36]">Preview with sample order details. Customers receive the same review flow personalized to their order.</p>}
      {loading ? <div className="rounded-3xl bg-white p-8 text-sm text-[#716d64]">Preparing your review…</div> : error && !order ? <div role="alert" className="rounded-3xl bg-white p-8">{error}</div> : sent || order?.submitted ? (
        <section className="rounded-3xl border border-[#e8e0d2] bg-white px-7 py-14 text-center shadow-sm sm:px-12"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e7efe8] text-[#355b48]"><Check /></span><p className="mt-6 text-[10px] font-bold tracking-[.3em] text-[#9b7e4a]">THANK YOU</p><h1 className="mt-3 font-serif text-4xl">Your words help us find the next note.</h1><p className="mx-auto mt-4 max-w-md text-sm leading-6 text-[#716d64]">Your review for order #{order?.orderNumber} has been received.</p></section>
      ) : order ? <><section className="mb-6 rounded-3xl bg-[#20382f] p-7 text-white sm:p-10"><p className="text-[10px] font-semibold tracking-[.3em] text-[#d7c397]">ORDER #{order.orderNumber}</p><h1 className="mt-4 max-w-xl font-serif text-4xl leading-tight sm:text-5xl">How did your HUME experience unfold?</h1><p className="mt-4 text-sm text-white/65">Hi {order.customerName || "there"}, tell us about the whole purchase, then the fragrances that made it yours.</p><div className="mt-6 flex flex-wrap gap-2">{order.items.map(item => <span key={item.id} className="rounded-full border border-white/15 bg-white/5 px-3 py-1.5 text-xs">{item.name}</span>)}</div></section>
        <section className="rounded-3xl border border-[#e8e0d2] bg-white p-6 shadow-sm sm:p-9">
          <div className="border-b border-[#eee9e1] pb-7"><p className="text-[10px] font-bold tracking-[.24em] text-[#9b7e4a]">THE WHOLE EXPERIENCE</p><h2 className="mt-2 font-serif text-2xl">How was your purchase overall?</h2><p className="mt-1 text-xs text-[#817b71]">Ordering, delivery, presentation and the fragrances together.</p><div className="mt-4">{stars(overallRating, setOverallRating, "Overall purchase rating")}</div><textarea value={overallContent} onChange={event => setOverallContent(event.target.value)} maxLength={1200} placeholder="What stood out from order to unboxing?" className="mt-4 min-h-24 w-full resize-y rounded-2xl border border-[#e7e0d4] bg-[#fcfbf8] p-4 text-sm outline-none focus:border-[#ad9362]" /></div>
          <div className="space-y-7 pt-7">{order.items.map((item, index) => <article key={item.id} className="rounded-2xl border border-[#e9e2d7] bg-[#fcfbf8] p-5"><div className="flex items-start justify-between gap-4"><div><p className="text-[9px] font-semibold tracking-[.22em] text-[#a18b61]">FRAGRANCE {String(index + 1).padStart(2, "0")}</p><h3 className="mt-1 font-serif text-xl">{item.name}</h3></div><span className="rounded-full bg-[#f0ece4] px-2.5 py-1 text-[10px] text-[#77736b]">× {item.quantity}</span></div><div className="mt-3">{stars(ratings[item.id] || 0, rating => setRatings(current => ({ ...current, [item.id]: rating })), `${item.name} rating`)}</div><div className="mt-4 flex flex-wrap gap-2">{moments.map(moment => <button key={moment} type="button" onClick={() => setSelectedMoments(current => { const values = current[item.id] || []; return { ...current, [item.id]: values.includes(moment) ? values.filter(value => value !== moment) : [...values, moment] }; })} className={`rounded-full border px-3 py-1.5 text-[11px] transition ${selectedMoments[item.id]?.includes(moment) ? "border-[#355b48] bg-[#e8efe9] text-[#294737]" : "border-[#e7e0d4] text-[#716d64] hover:border-[#b9a47a]"}`}>{moment}</button>)}</div><textarea value={feedback[item.id] || ""} onChange={event => setFeedback(current => ({ ...current, [item.id]: event.target.value }))} maxLength={800} placeholder={`What do you think of ${item.name}? Tell us about the scent, wear or occasion.`} className="mt-4 min-h-20 w-full resize-y rounded-xl border border-[#e7e0d4] bg-white p-3 text-sm outline-none focus:border-[#ad9362]" /></article>)}</div>
          {error && <p role="alert" className="mt-5 text-sm text-red-700">{error}</p>}<div className="mt-7 flex flex-wrap items-center justify-between gap-3 border-t border-[#eee9e1] pt-6"><p className="text-xs text-[#817b71]">Your review is linked to this verified order.</p><button type="button" disabled={!ready || busy} onClick={submit} className="inline-flex items-center gap-2 rounded-full bg-[#20382f] px-6 py-3 text-xs font-semibold uppercase tracking-[.14em] text-white transition hover:bg-[#314d41] disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Sending…" : "Send my review"} <Sparkles className="h-4 w-4 text-[#d7c397]" /></button></div>
        </section></> : null}
    </div>
  </main>;
}
