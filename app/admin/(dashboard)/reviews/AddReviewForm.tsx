"use client";

import { useState, type FormEvent } from "react";
import { Plus, Star } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "@/hooks/use-toast";
import type { AdminReviewRow } from "./ReviewsPanel";

export type ReviewProductOption = { id: string; name: string; visibility: string };

export function AddReviewForm({ products, onCreated }: {
  products: ReviewProductOption[];
  onCreated: (review: AdminReviewRow) => void;
}) {
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [rating, setRating] = useState(5);
  const fieldClass = "mt-2 w-full rounded-xl border border-white/15 bg-black/30 px-3 py-2.5 text-sm text-white outline-none focus:border-violet-300/60";

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    const form = event.currentTarget;
    const values = new FormData(form);
    setSaving(true);
    setError("");
    try {
      const response = await fetch("/api/admin/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "createReview", productId: values.get("productId"),
          author: values.get("author"),
          rating, title: values.get("title"), content: values.get("content"),
          date: values.get("date"), verified: values.get("verified") === "on",
        }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Failed to add review");
      onCreated(data.review);
      form.reset();
      setRating(5);
      setOpen(false);
      toast({ title: "Review added", description: "Reviews for public products also appear on the home page." });
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to add review");
    } finally {
      setSaving(false);
    }
  }

  return (
    <section className="rounded-3xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="font-semibold text-white">Add a customer review</h2>
          <p className="mt-1 text-sm text-white/45">Publish customer feedback on a product and in the latest home page reviews.</p>
        </div>
        <Button type="button" onClick={() => setOpen(!open)} disabled={saving || !products.length} aria-expanded={open} aria-controls="add-review-form" className="gap-2">
          <Plus className="h-4 w-4" />{open ? "Close form" : "Add review"}
        </Button>
      </div>
      {open && <form id="add-review-form" onSubmit={submit} className="mt-5 space-y-4">
        <fieldset disabled={saving} className="grid gap-4 disabled:opacity-60 sm:grid-cols-2">
          <legend className="sr-only">Customer review details</legend>
          <label className="text-sm text-white/70 sm:col-span-2">Product
            <select name="productId" required defaultValue="" className={fieldClass}>
              <option value="" disabled>Choose a product</option>
              {products.map(product => <option key={product.id} value={product.id}>{product.name}{product.visibility !== "public" ? " (not shown on home page)" : ""}</option>)}
            </select>
          </label>
          <label className="text-sm text-white/70">Customer name
            <input name="author" required minLength={2} maxLength={80} autoComplete="name" className={fieldClass} />
          </label>
          <div>
            <p id="add-review-rating" className="text-sm text-white/70">Rating</p>
            <div role="group" aria-labelledby="add-review-rating" className="mt-2 flex gap-1">
              {[1, 2, 3, 4, 5].map(value => <button key={value} type="button" aria-label={`${value} star${value === 1 ? "" : "s"}`} aria-pressed={rating === value} onClick={() => setRating(value)} className="rounded-lg p-2 focus-visible:outline-2 focus-visible:outline-violet-300">
                <Star className={`h-6 w-6 ${value <= rating ? "fill-amber-300 text-amber-300" : "text-white/25"}`} />
              </button>)}
            </div>
          </div>
          <label className="text-sm text-white/70">Review date
            <input name="date" type="date" required defaultValue={new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Kolkata" }).format(new Date())} className={fieldClass} />
          </label>
          <label className="text-sm text-white/70 sm:col-span-2">Review title
            <input name="title" required minLength={3} maxLength={120} className={fieldClass} />
          </label>
          <label className="text-sm text-white/70 sm:col-span-2">Review
            <textarea name="content" required minLength={5} maxLength={1200} rows={4} className={fieldClass} />
          </label>
          <label className="flex items-center gap-3 text-sm text-white/70 sm:col-span-2">
            <input name="verified" type="checkbox" className="h-4 w-4 accent-violet-300" />Verified purchase — only select after confirming the customer’s purchase
          </label>
        </fieldset>
        {error && <p role="alert" className="text-sm text-red-300">{error}</p>}
        <Button type="submit" disabled={saving}>{saving ? "Publishing…" : "Publish review"}</Button>
      </form>}
    </section>
  );
}
