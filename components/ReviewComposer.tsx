"use client";

import * as Dialog from "@radix-ui/react-dialog";
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Camera, Check, Loader2, PenLine, Star, X } from "lucide-react";
import type { Review } from "@/data/perfumes";

type Photo = { file: File; preview: string };

export default function ReviewComposer({ products, productId, onPosted, triggerClassName }: {
  products: { id: string; name: string }[];
  productId?: string;
  onPosted?: (review: Review) => void;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const formId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const uploadedPhoto = useRef<{ file: File; url: string } | null>(null);
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(productId || "");
  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState("");
  const [photo, setPhoto] = useState<Photo | null>(null);
  const fieldClass = "mt-1.5 min-h-11 w-full min-w-0 rounded-xl border border-black/10 bg-white px-3 text-base text-zinc-900 outline-none transition focus:border-[#a58c60] focus:ring-2 focus:ring-[#a58c60]/10";

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.preview); }, [photo]);

  useEffect(() => {
    if (!open) return;
    // Keep the submit button above the on-screen keyboard as well as browser chrome.
    const viewport = window.visualViewport;
    function fitDialog() {
      const panel = dialogRef.current;
      if (!panel) return;
      const height = viewport?.height || window.innerHeight;
      panel.style.maxHeight = `${Math.max(180, height - 24)}px`;
      panel.style.top = `${(viewport?.offsetTop || 0) + height / 2}px`;
    }
    const frame = requestAnimationFrame(fitDialog);
    viewport?.addEventListener("resize", fitDialog);
    viewport?.addEventListener("scroll", fitDialog);
    window.addEventListener("resize", fitDialog);
    return () => {
      cancelAnimationFrame(frame);
      viewport?.removeEventListener("resize", fitDialog);
      viewport?.removeEventListener("scroll", fitDialog);
      window.removeEventListener("resize", fitDialog);
    };
  }, [open]);

  function selectPhoto(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/jpeg", "image/png", "image/webp", "image/gif"].includes(file.type) || file.size > 5 * 1024 * 1024) {
      setError("Choose a JPG, PNG, WebP or GIF photo under 5 MB.");
      return;
    }
    setError("");
    uploadedPhoto.current = null;
    setPhoto({ file, preview: URL.createObjectURL(file) });
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      const images: string[] = [];
      if (photo) {
        let url = uploadedPhoto.current?.file === photo.file ? uploadedPhoto.current.url : "";
        if (!url) {
          const upload = new FormData();
          upload.append("file", photo.file);
          const response = await fetch("/api/reviews/upload", { method: "POST", body: upload });
          const result = await response.json();
          if (!response.ok || !result.urls?.[0]) throw new Error(result.error || "Your photo could not be uploaded. Please try again.");
          url = result.urls[0];
          uploadedPhoto.current = { file: photo.file, url };
        }
        images.push(url);
      }
      const fragrance = productId || selectedProduct;
      const response = await fetch(fragrance ? `/api/products/${encodeURIComponent(fragrance)}/reviews` : "/api/reviews", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ author: author.trim(), rating, content: content.trim(), images, reviewerLanguage: "review" }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.details?.[0]?.message || data.error || "Your review could not be posted. Please try again.");
      onPosted?.(data as Review);
      setOpen(false);
      setSuccess(true);
      setAuthor("");
      setRating(5);
      setContent("");
      setPhoto(null);
      uploadedPhoto.current = null;
      if (!productId) setSelectedProduct("");
      router.refresh();
    } catch (err) {
      setError(err instanceof Error ? err.message : "Your review could not be posted. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <Dialog.Root open={open} onOpenChange={next => { if (!saving) setOpen(next); }}>
      <div className="text-center">
        <Dialog.Trigger asChild>
          <button type="button" className={triggerClassName || "inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-[#191713] px-6 py-3 text-sm font-medium text-white shadow-sm transition hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-4 focus-visible:outline-[#a58c60]"}>
            <PenLine size={15} />Write a review
          </button>
        </Dialog.Trigger>
        {success && <p role="status" className="mt-3 inline-flex items-center gap-2 text-sm text-emerald-700"><Check size={15} />Thank you! Your review has been published.</p>}
      </div>
      <Dialog.Portal>
        <Dialog.Overlay className="fixed inset-0 z-[200] bg-black/45 backdrop-blur-sm data-[state=open]:animate-in data-[state=open]:fade-in motion-reduce:animate-none" />
        <Dialog.Content ref={dialogRef} onOpenAutoFocus={event => { event.preventDefault(); dialogRef.current?.focus(); }} tabIndex={-1} className="fixed left-1/2 top-1/2 z-[201] grid max-h-[calc(100dvh-24px)] w-[calc(100%-24px)] max-w-[460px] -translate-x-1/2 -translate-y-1/2 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden rounded-[26px] border border-black/10 bg-[#fbfaf7] text-zinc-900 shadow-2xl outline-none">
          <header className="border-b border-black/[0.06] px-5 pb-4 pt-5 sm:px-6">
            <p className="text-[9px] font-semibold uppercase tracking-[0.22em] text-[#8b7551]">The HUME community</p>
            <Dialog.Title className="mt-1 pr-10 font-serif text-[28px] font-light leading-tight">Your scent story</Dialog.Title>
            <Dialog.Description className="mt-1 text-xs leading-relaxed text-zinc-500">Share what you loved about your fragrance.</Dialog.Description>
            <Dialog.Close disabled={saving} aria-label="Close review form" className="absolute right-3 top-3 flex h-11 w-11 items-center justify-center rounded-full text-zinc-500 transition hover:bg-black/5 focus-visible:outline-2 focus-visible:outline-[#a58c60] disabled:opacity-40"><X size={19} /></Dialog.Close>
          </header>
          <form id={formId} onSubmit={submit} className="min-h-0 space-y-4 overflow-y-auto overscroll-contain px-5 py-4 sm:px-6">
            <fieldset disabled={saving} className="min-w-0 space-y-4 disabled:opacity-60">
              <legend className="sr-only">Write your review</legend>
              {!productId && <label className="block text-xs font-medium">Fragrance <span className="font-normal text-zinc-400">(optional)</span>
                <select value={selectedProduct} onChange={event => setSelectedProduct(event.target.value)} name="productId" className={fieldClass}>
                  <option value="">General HUME review</option>
                  {products.map(product => <option key={product.id} value={product.id}>{product.name}</option>)}
                </select>
              </label>}
              <div className="flex min-w-0 items-end gap-3">
                <label className="min-w-0 flex-1 text-xs font-medium">Your name
                  <input name="author" value={author} onChange={event => setAuthor(event.target.value)} required minLength={2} maxLength={80} autoComplete="name" placeholder="e.g. Aditi" className={fieldClass} />
                </label>
                <div className="relative shrink-0">
                  <label className="flex h-[66px] w-[70px] cursor-pointer flex-col items-center justify-center gap-1 overflow-hidden rounded-xl border border-dashed border-[#bda987]/60 bg-white text-[9px] text-zinc-500 focus-within:ring-2 focus-within:ring-[#a58c60]">
                    {photo ? <>
                      {/* eslint-disable-next-line @next/next/no-img-element */}
                      <img src={photo.preview} alt="Your selected review photo" className="absolute inset-0 h-full w-full object-cover" />
                    </> : <><Camera size={20} /><span>Add photo</span></>}
                    <input type="file" aria-label="Add a review photo (optional)" accept="image/jpeg,image/png,image/webp,image/gif" onChange={selectPhoto} className="sr-only" />
                  </label>
                  {photo && <button type="button" aria-label="Remove review photo" onClick={() => { setPhoto(null); uploadedPhoto.current = null; }} className="absolute -right-2 -top-2 flex h-7 w-7 items-center justify-center rounded-full border border-black/10 bg-white shadow-sm"><X size={13} /></button>}
                </div>
              </div>
              <fieldset>
                <legend className="text-xs font-medium">Your rating</legend>
                <div className="mt-1 flex items-center gap-1" role="radiogroup" aria-label="Your rating">
                  {[1, 2, 3, 4, 5].map(star => <label key={star} className="relative flex h-11 w-11 cursor-pointer items-center justify-center rounded-xl">
                    <input type="radio" name="rating" value={star} checked={rating === star} onChange={() => setRating(star)} aria-label={`${star} star${star === 1 ? "" : "s"}`} className="peer absolute inset-0 z-10 h-full w-full cursor-pointer opacity-0" />
                    <span aria-hidden="true" className="pointer-events-none absolute inset-0 rounded-xl peer-focus-visible:ring-2 peer-focus-visible:ring-[#a58c60]" />
                    <Star aria-hidden="true" size={28} strokeWidth={1.25} className={`pointer-events-none ${star <= rating ? "fill-[#b59660] text-[#b59660]" : "text-[#d9d2c5]"}`} />
                  </label>)}
                  <span className="ml-1 text-xs text-zinc-400">{rating}/5</span>
                </div>
              </fieldset>
              <label className="block text-xs font-medium">Your review
                <textarea name="content" value={content} onChange={event => setContent(event.target.value)} required minLength={5} maxLength={1200} rows={3} placeholder="The scent, the feeling, the compliments…" className={`${fieldClass} min-h-[92px] resize-none py-3`} />
              </label>
            </fieldset>
          </form>
          <footer className="border-t border-black/[0.06] bg-[#fbfaf7] px-5 pb-[max(16px,env(safe-area-inset-bottom))] pt-3 sm:px-6">
            {error && <p role="alert" className="mb-3 rounded-xl bg-red-50 px-3 py-2.5 text-xs leading-relaxed text-red-700">{error}</p>}
            <button type="submit" form={formId} disabled={saving} className="flex min-h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#191713] px-5 py-3 text-sm font-medium text-white transition hover:bg-black focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#a58c60] disabled:opacity-60">
              {saving ? <><Loader2 size={16} className="animate-spin" />Posting your review…</> : <>Post review<ArrowUpRight size={16} /></>}
            </button>
          </footer>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
}
