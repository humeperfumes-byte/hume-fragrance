"use client";

import Image from "next/image";
import { useEffect, useMemo, useState } from "react";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, Sparkles, Star } from "lucide-react";

type Item = { id: string; name: string; quantity: number; image: string | null };
type OrderReview = { orderNumber: string; customerName: string; items: Item[]; submitted: boolean };
const moments = ["First impression", "Lasting power", "Compliments", "My signature"];
const previewOrder: OrderReview = { orderNumber: "HF-10482", customerName: "Aarav", submitted: false, items: [
  { id: "sample-blue", name: "Blue Talisman", quantity: 1, image: "/images/perfume-finder/blue.webp" },
  { id: "ombre-leather", name: "Leather Eclipse · inspired by Ombré Leather", quantity: 1, image: "/images/perfume-1.jpg" },
] };

export default function OrderReviewExperience({ preview = false }: { preview?: boolean }) {
  const search = useSearchParams();
  const token = search.get("token") || "";
  const [order, setOrder] = useState<OrderReview | null>(preview ? previewOrder : null);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(!preview);
  const [overallRating, setOverallRating] = useState(0);
  const [overallContent, setOverallContent] = useState("");
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [feedback, setFeedback] = useState<Record<string, string>>({});
  const [selectedMoments, setSelectedMoments] = useState<Record<string, string[]>>({});
  const [busy, setBusy] = useState(false);
  const [sent, setSent] = useState(false);

  useEffect(() => {
    if (preview) return;
    if (!token) { setError("This review link is missing or invalid."); setLoading(false); return; }
    fetch(`/api/order-review?token=${encodeURIComponent(token)}`).then(async response => {
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load your review.");
      setOrder(data);
    }).catch(reason => setError(reason instanceof Error ? reason.message : "Could not load your review.")).finally(() => setLoading(false));
  }, [token, preview]);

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

  const stars = (value: number, setValue: (rating: number) => void, label: string, compact = false) => (
    <div role="group" aria-label={label} className="flex gap-1">
      {[1, 2, 3, 4, 5].map(star => <button key={star} type="button" aria-label={`${star} stars`} aria-pressed={value === star} onClick={() => setValue(star)} className="rounded-lg p-1 transition hover:scale-110 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d4b576]"><Star className={`${compact ? "h-5 w-5" : "h-6 w-6"} ${star <= value ? "fill-[#d5b675] text-[#d5b675]" : "text-[#c9c2b5]"}`} /></button>)}
    </div>
  );

  return <main className="min-h-screen bg-[#f2eee6] px-4 py-5 text-[#20231f] sm:px-7 sm:py-9">
    <div className="mx-auto max-w-5xl">
      <header className="mb-5 flex items-center justify-between border-b border-[#d9d1c3] pb-4">
        <div className="font-serif text-lg tracking-[.12em]">HUME <span className="text-[#a8874e]">/</span> NOTES</div>
        {order && <span className="text-[10px] tracking-[.2em] text-[#817b71]">ORDER {order.orderNumber}</span>}
      </header>
      {preview && <p className="mb-4 rounded-xl border border-[#d8c39a] bg-[#fffaf0] px-4 py-2.5 text-xs text-[#725c36]">Sample preview · showing a personalized perfume review</p>}
      {loading ? <div className="rounded-3xl bg-white p-8 text-sm text-[#716d64]">Loading…</div> : error && !order ? <div role="alert" className="rounded-3xl bg-white p-8">{error}</div> : sent || order?.submitted ? (
        <section className="rounded-[28px] border border-[#e8e0d2] bg-white px-7 py-14 text-center shadow-sm"><span className="mx-auto flex h-14 w-14 items-center justify-center rounded-full bg-[#e7efe8] text-[#355b48]"><Check /></span><h1 className="mt-5 font-serif text-3xl">Thank you, {order?.customerName || "scent lover"}.</h1><p className="mt-2 text-sm text-[#716d64]">Your note is now part of the HUME story.</p></section>
      ) : order ? <><section className="relative mb-5 overflow-hidden rounded-[28px] bg-[#20382f] px-6 py-7 text-white sm:px-9 sm:py-9"><div className="pointer-events-none absolute -right-12 -top-20 h-64 w-64 rounded-full border border-white/10"/><div className="pointer-events-none absolute -right-2 -top-10 h-44 w-44 rounded-full border border-white/10"/><p className="text-[9px] font-semibold tracking-[.28em] text-[#d7c397]">A NOTE AFTER THE UNBOXING</p><h1 className="mt-3 max-w-xl font-serif text-3xl leading-tight sm:text-4xl">How did your fragrances find you?</h1><p className="mt-2 text-xs text-white/65">A quick rating for the order, then a note for each scent.</p></section>
        <div className="grid gap-5 lg:grid-cols-[.78fr_1.22fr]">
          <section className="h-fit rounded-[26px] border border-[#e7e0d4] bg-white p-5 sm:p-6"><p className="text-[9px] font-bold tracking-[.22em] text-[#9b7e4a]">THE WHOLE ORDER</p><h2 className="mt-2 font-serif text-2xl">The experience</h2><p className="mt-1 text-[11px] text-[#817b71]">From checkout to first spray.</p><div className="mt-3">{stars(overallRating, setOverallRating, "Overall purchase rating")}</div><textarea value={overallContent} onChange={event => setOverallContent(event.target.value)} maxLength={1200} placeholder="One thing you loved…" className="mt-3 min-h-20 w-full resize-y rounded-xl border border-[#e7e0d4] bg-[#fcfbf8] p-3 text-sm outline-none focus:border-[#ad9362]" /></section>
          <section className="rounded-[26px] border border-[#e7e0d4] bg-white p-5 sm:p-6"><div className="mb-4 flex items-end justify-between"><div><p className="text-[9px] font-bold tracking-[.22em] text-[#9b7e4a]">YOUR SCENTS</p><h2 className="mt-1 font-serif text-2xl">The personal notes</h2></div><Sparkles className="mb-1 h-4 w-4 text-[#ad9362]"/></div>
            <div className="space-y-3">{order.items.map((item, index) => <article key={item.id} className="overflow-hidden rounded-2xl border border-[#eee9e1] bg-[#fcfbf8]"><div className="flex gap-3 p-3 sm:gap-4 sm:p-4"><div className="relative h-24 w-[76px] shrink-0 overflow-hidden rounded-xl bg-[#e8e1d6] sm:h-28 sm:w-[90px]">{item.image && <Image src={item.image} alt={item.name} fill sizes="90px" className="object-cover" />}</div><div className="min-w-0 flex-1"><div className="flex items-start justify-between gap-2"><div><p className="text-[8px] tracking-[.19em] text-[#a18b61]">SCENT 0{index + 1}</p><h3 className="mt-1 font-serif text-lg leading-tight">{item.name}</h3></div><span className="rounded-full bg-[#f0ece4] px-2 py-1 text-[9px] text-[#77736b]">×{item.quantity}</span></div><div className="mt-1">{stars(ratings[item.id] || 0, rating => setRatings(current => ({ ...current, [item.id]: rating })), `${item.name} rating`, true)}</div></div></div><div className="border-t border-[#eee9e1] px-3 pb-3 pt-2 sm:px-4"><div className="flex flex-wrap gap-1.5">{moments.map(moment => <button key={moment} type="button" onClick={() => setSelectedMoments(current => { const values = current[item.id] || []; return { ...current, [item.id]: values.includes(moment) ? values.filter(value => value !== moment) : [...values, moment] }; })} className={`rounded-full border px-2.5 py-1 text-[9px] transition ${selectedMoments[item.id]?.includes(moment) ? "border-[#355b48] bg-[#e8efe9] text-[#294737]" : "border-[#e7e0d4] text-[#716d64] hover:border-[#b9a47a]"}`}>{moment}</button>)}</div><textarea value={feedback[item.id] || ""} onChange={event => setFeedback(current => ({ ...current, [item.id]: event.target.value }))} maxLength={800} placeholder="A few words about this scent…" className="mt-2 min-h-14 w-full resize-y rounded-lg border border-[#e7e0d4] bg-white p-2.5 text-xs outline-none focus:border-[#ad9362]" /></div></article>)}</div>
            {error && <p role="alert" className="mt-3 text-xs text-red-700">{error}</p>}<div className="mt-4 flex flex-wrap items-center justify-between gap-3 border-t border-[#eee9e1] pt-4"><p className="text-[10px] text-[#817b71]">Your review is linked to this order.</p><button type="button" disabled={!ready || busy} onClick={submit} className="inline-flex items-center gap-2 rounded-full bg-[#20382f] px-5 py-2.5 text-[10px] font-semibold uppercase tracking-[.13em] text-white transition hover:bg-[#314d41] disabled:cursor-not-allowed disabled:opacity-40">{busy ? "Saving…" : "Leave your note"} <ArrowRight className="h-3.5 w-3.5 text-[#d7c397]" /></button></div>
          </section>
        </div></> : null}
    </div>
  </main>;
}
