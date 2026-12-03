"use client";

import * as Dialog from "@radix-ui/react-dialog";
import Image from "next/image";
import { useEffect, useId, useRef, useState, type ChangeEvent, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { ArrowUpRight, Camera, Check, Loader2, PenLine, Star, X } from "lucide-react";
import type { Review } from "@/data/perfumes";
import { withCloudinaryTransforms } from "@/lib/cloudinary";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";

type Photo = { file: File; preview: string };
const MAX_PHOTOS = 4;
const MAX_FILE_SIZE = 5 * 1024 * 1024;
const ALLOWED_TYPES = new Set(["image/jpeg", "image/png", "image/webp", "image/gif"]);

export default function ReviewComposer({ products, productId, onPosted, triggerClassName }: {
  products: { id: string; name: string; inspiration?: string; image?: string }[];
  productId?: string;
  onPosted?: (review: Review) => void;
  triggerClassName?: string;
}) {
  const router = useRouter();
  const formId = useId();
  const fragranceId = useId();
  const dialogRef = useRef<HTMLDivElement>(null);
  const uploadedPhotos = useRef(new Map<File, string>());
  const [open, setOpen] = useState(false);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState(false);
  const [selectedProduct, setSelectedProduct] = useState(productId || "");
  const [author, setAuthor] = useState("");
  const [rating, setRating] = useState(5);
  const [content, setContent] = useState("");
  const [photos, setPhotos] = useState<Photo[]>([]);
  const selectedProductOption = products.find(product => product.id === selectedProduct);
  const fieldClass = "mt-1.5 min-h-11 w-full min-w-0 rounded-xl border border-black/10 bg-white px-3 text-base text-zinc-900 outline-none transition focus:border-[#a58c60] focus:ring-2 focus:ring-[#a58c60]/10";

  useEffect(() => () => { photos.forEach(photo => URL.revokeObjectURL(photo.preview)); }, [photos]);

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
    const files = Array.from(event.target.files || []);
    event.target.value = "";
    if (files.length === 0) return;
    const remaining = MAX_PHOTOS - photos.length;
    const validFiles = files.filter(file => ALLOWED_TYPES.has(file.type) && file.size <= MAX_FILE_SIZE).slice(0, remaining);
    if (validFiles.length < files.length) {
      if (remaining === 0 || files.length > remaining) setError("You can add up to 4 photos.");
      else setError("Choose JPG, PNG, WebP or GIF photos under 5 MB each.");
    } else {
      setError("");
    }
    if (validFiles.length === 0) {
      return;
    }
    const addedPhotos = validFiles.map(file => ({ file, preview: URL.createObjectURL(file) }));
    setPhotos(current => [...current, ...addedPhotos]);
  }

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (saving) return;
    setSaving(true);
    setError("");
    setSuccess(false);
    try {
      let images = photos.map(photo => uploadedPhotos.current.get(photo.file) || "");
      const missingPhotos = photos.filter(photo => !uploadedPhotos.current.has(photo.file));
      if (missingPhotos.length > 0) {
        const upload = new FormData();
        missingPhotos.forEach(photo => upload.append("file", photo.file));
        const response = await fetch("/api/reviews/upload", { method: "POST", body: upload });
        const result = await response.json();
        if (!response.ok || !Array.isArray(result.urls) || result.urls.length !== missingPhotos.length) {
          throw new Error(result.error || "Your photos could not be uploaded. Please try again.");
        }
        missingPhotos.forEach((photo, index) => uploadedPhotos.current.set(photo.file, result.urls[index]));
        images = photos.map(photo => uploadedPhotos.current.get(photo.file) || "");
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
      setPhotos([]);
      uploadedPhotos.current.clear();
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
              {!productId && <div className="block text-xs font-medium">
                <label id={`${fragranceId}-label`} htmlFor={fragranceId}>Fragrance <span className="font-normal text-zinc-400">(optional)</span></label>
                <Select value={selectedProduct || "general"} onValueChange={value => setSelectedProduct(value === "general" ? "" : value)}>
                  <SelectTrigger id={fragranceId} aria-labelledby={`${fragranceId}-label`} className={`${fieldClass} mt-1.5 h-auto min-h-14 rounded-xl py-1.5 text-left`}>
                    <SelectValue placeholder="Choose a fragrance">
                      {selectedProductOption && <ReviewProductOption product={selectedProductOption} compact />}
                    </SelectValue>
                  </SelectTrigger>
                  <SelectContent position="popper" align="start" className="z-[220] max-h-[min(60dvh,400px)] w-[var(--radix-select-trigger-width)] rounded-2xl border border-black/10 bg-white p-1.5 shadow-2xl">
                    <SelectItem value="general" textValue="General HUME review" className="min-h-11 rounded-xl py-2 pr-3 pl-8 text-sm">General HUME review</SelectItem>
                    {products.map(product => <SelectItem key={product.id} value={product.id} textValue={`${product.name} Inspired by ${product.inspiration || product.name}`} className="min-h-16 rounded-xl py-2 pr-3 pl-8 text-sm focus:bg-[#f7f3ec] focus:text-zinc-900">
                      <ReviewProductOption product={product} />
                    </SelectItem>)}
                  </SelectContent>
                </Select>
              </div>}
              <label className="block min-w-0 text-xs font-medium">Your name
                  <input name="author" value={author} onChange={event => setAuthor(event.target.value)} required minLength={2} maxLength={80} autoComplete="name" placeholder="e.g. Aditi" className={fieldClass} />
              </label>
              <div>
                <div className="mb-2 flex items-center justify-between text-xs font-medium">
                  <span>Photos <span className="font-normal text-zinc-400">(optional)</span></span>
                  <span className="text-[10px] text-zinc-400">{photos.length}/{MAX_PHOTOS}</span>
                </div>
                <div className="flex flex-wrap gap-2">
                  {photos.map((photo, index) => <div key={`${photo.file.name}-${index}`} className="relative h-16 w-16 overflow-hidden rounded-xl border border-black/10 bg-white">
                    {/* eslint-disable-next-line @next/next/no-img-element */}
                    <img src={photo.preview} alt={`Selected review photo ${index + 1}`} className="h-full w-full object-cover" />
                    <button type="button" aria-label={`Remove photo ${index + 1}`} onClick={() => { uploadedPhotos.current.delete(photo.file); setPhotos(current => current.filter((_, photoIndex) => photoIndex !== index)); }} className="absolute right-1 top-1 flex h-6 w-6 items-center justify-center rounded-full border border-black/10 bg-white/95 shadow-sm"><X size={13} /></button>
                  </div>)}
                  {photos.length < MAX_PHOTOS && <label className="flex h-16 w-20 cursor-pointer flex-col items-center justify-center gap-1 rounded-xl border border-dashed border-[#bda987]/60 bg-white text-[10px] text-zinc-500 focus-within:ring-2 focus-within:ring-[#a58c60]">
                    <Camera size={18} /><span>Add photo</span>
                    <input type="file" aria-label="Add review photos (up to 4)" accept="image/jpeg,image/png,image/webp,image/gif" multiple onChange={selectPhoto} className="sr-only" />
                  </label>}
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

function ReviewProductOption({ product, compact = false }: {
  product: { name: string; inspiration?: string; image?: string };
  compact?: boolean;
}) {
  return <span className={`flex min-w-0 items-center ${compact ? "gap-2.5" : "gap-3"}`}>
    <Image src={withCloudinaryTransforms(product.image || "/images/logo.png", { width: 120 })} alt="" width={compact ? 42 : 48} height={compact ? 42 : 48} unoptimized className={`shrink-0 rounded-lg bg-[#f7f4ee] object-cover ${compact ? "h-[42px] w-[42px]" : "h-12 w-12"}`} />
    <span className="flex min-w-0 flex-col text-left">
      <span className="truncate text-sm font-medium text-zinc-900">{product.name}</span>
      <span className="mt-0.5 truncate text-[11px] font-normal leading-4 text-zinc-500">Inspired by {product.inspiration || product.name}</span>
    </span>
  </span>;
}
