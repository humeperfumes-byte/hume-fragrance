"use client";

import Image from "next/image";
import Link from "next/link";
import { useCallback, useEffect, useState, type FormEvent } from "react";
import { ArrowDown, ArrowUp, Check, ExternalLink, Plus, Search, Sparkles, X } from "lucide-react";
import SiteLoading from "@/components/SiteLoading";
import { withCloudinaryTransforms } from "@/lib/cloudinary";
import { formatINR } from "@/lib/currency";
import {
  collectionSlug,
  COLLECTION_THEMES,
  type HomepageCollection,
  type SavedHomepageCollection,
} from "@/lib/homepage-collections";

type Product = {
  id: string; name: string; gender: string; images: string[]; price: number;
  badges?: { soldOut?: boolean; comingSoon?: boolean };
};
const emptyCollection: HomepageCollection = {
  id: "", title: "", description: "", theme: "champagne", enabled: false,
  sortOrder: 100, productIds: [],
};
const inputClass = "min-h-11 w-full rounded-xl border border-white/10 bg-black/20 px-3 py-2 text-sm text-white outline-none focus:border-[#c9b3ff]/50";

function ProductImage({ product, className = "" }: { product: Product; className?: string }) {
  return product.images[0] ? (
    <Image
      src={withCloudinaryTransforms(product.images[0], { width: 320 })}
      alt=""
      width={120}
      height={160}
      unoptimized
      className={`object-cover ${className}`}
    />
  ) : <span className={`block bg-white/10 ${className}`} />;
}

export default function HomepageSpecialsManager() {
  const [collections, setCollections] = useState<SavedHomepageCollection[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [forms, setForms] = useState<Record<string, HomepageCollection>>({ new: emptyCollection });
  const [active, setActive] = useState("new");
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const form = forms[active] ?? emptyCollection;
  const saved = collections.find(collection => collection.id === active);
  const theme = COLLECTION_THEMES[form.theme];
  const selected = form.productIds.map(id => products.find(product => product.id === id));
  const filteredProducts = products.filter(product =>
    `${product.name} ${product.gender}`.toLowerCase().includes(query.toLowerCase().trim()),
  );

  const load = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const response = await fetch("/api/admin/homepage-collections", { cache: "no-store", signal: AbortSignal.timeout(60000) });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The collections could not be loaded.");
      setCollections(data.collections);
      setProducts(data.products);
      setForms(Object.fromEntries([
        ["new", emptyCollection],
        ...data.collections.map((collection: SavedHomepageCollection) => [collection.id, collection]),
      ]));
      setActive(current => data.collections.some((collection: SavedHomepageCollection) => collection.id === current)
        ? current : data.collections[0]?.id ?? "new");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "Could not load collections.");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { void load(); }, [load]);

  const update = (patch: Partial<HomepageCollection>) => {
    setForms(current => ({ ...current, [active]: { ...form, ...patch } }));
    setNotice("");
  };

  const toggleProduct = (id: string) => update({
    productIds: form.productIds.includes(id) ? form.productIds.filter(selectedId => selectedId !== id) : [...form.productIds, id],
  });

  const moveProduct = (index: number, direction: number) => {
    const productIds = [...form.productIds];
    const destination = index + direction;
    if (destination < 0 || destination >= productIds.length) return;
    [productIds[index], productIds[destination]] = [productIds[destination], productIds[index]];
    update({ productIds });
  };

  const save = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const id = active === "new" ? collectionSlug(form.title) : active;
    if (id.length < 2) { setError("Use a title with at least two English letters or numbers."); return; }
    setSaving(true);
    setError("");
    setNotice("");
    try {
      const response = await fetch("/api/admin/homepage-collections", {
        method: saved ? "PUT" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ collection: { ...form, id }, expectedUpdatedAt: saved?.updatedAt }),
        signal: AbortSignal.timeout(60000),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "The collection could not be saved.");
      const collection = data.collection as SavedHomepageCollection;
      setCollections(current => [...current.filter(item => item.id !== collection.id), collection]
        .sort((a, b) => a.sortOrder - b.sortOrder || a.title.localeCompare(b.title)));
      setForms(current => ({ ...current, [collection.id]: collection, ...(active === "new" ? { new: emptyCollection } : {}) }));
      setActive(collection.id);
      setNotice(collection.enabled ? "Saved. This collection is enabled on the homepage." : "Saved as hidden. Enable it when you are ready.");
    } catch (failure) {
      setError(failure instanceof Error ? failure.message : "The collection could not be saved.");
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <SiteLoading dark title="Opening homepage specials" description="Loading your collections and perfume catalogue." />;

  return (
    <div className="mx-auto max-w-7xl space-y-5">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#c9b3ff]">Storefront collections</p>
          <h1 className="mt-2 text-2xl font-semibold">Homepage specials</h1>
          <p className="mt-2 max-w-xl text-sm text-white/60">Build seasonal perfume edits, choose their style, and decide when they appear.</p>
        </div>
        <button type="button" disabled={saving} onClick={() => { setActive("new"); setQuery(""); setError(""); setNotice(""); }} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#c9b3ff] px-4 text-sm font-semibold text-[#17131f] disabled:opacity-50">
          <Plus className="size-4" /> New collection
        </button>
      </header>

      {error && <div role="alert" className="rounded-xl border border-red-300/20 bg-red-400/10 p-4 text-sm text-red-100">{error}<button type="button" disabled={saving} onClick={() => void load()} className="ml-3 underline underline-offset-4">Reload saved data</button></div>}
      {notice && <p role="status" className="rounded-xl border border-emerald-300/20 bg-emerald-300/10 p-4 text-sm text-emerald-100">{notice}</p>}

      <div className="grid items-start gap-5 lg:grid-cols-[250px_minmax(0,1fr)]">
        <aside className="rounded-2xl border border-white/10 bg-[#141416] p-3">
          <h2 className="px-2 pb-3 pt-1 text-xs font-semibold uppercase tracking-widest text-white/50">Your collections</h2>
          <div className="flex gap-2 overflow-x-auto pb-1 lg:flex-col">
            {collections.map(collection => (
              <button key={collection.id} type="button" disabled={saving} onClick={() => { setActive(collection.id); setQuery(""); setError(""); setNotice(""); }} aria-current={active === collection.id ? "true" : undefined} className="min-w-40 rounded-xl border border-transparent px-3 py-3 text-left hover:bg-white/5 aria-current:border-[#c9b3ff]/30 aria-current:bg-[#c9b3ff]/10 lg:w-full">
                <span className="block text-sm font-semibold">{collection.title}</span>
                <span className="mt-1 flex items-center gap-2 text-xs text-white/55"><span className={collection.enabled ? "text-emerald-300" : ""}>{collection.enabled ? "Enabled" : "Hidden"}</span> · {collection.productIds.length} perfumes</span>
              </button>
            ))}
            {!collections.length && <p className="px-2 py-3 text-sm leading-relaxed text-white/50">Create your first edit, such as Christmas Special, New Year Special or Winter Special.</p>}
            {active === "new" && <p className="rounded-xl border border-dashed border-[#c9b3ff]/30 px-3 py-3 text-sm text-[#c9b3ff]">New collection</p>}
          </div>
        </aside>

        <form onSubmit={save} className="min-w-0 space-y-5">
          <fieldset disabled={saving} className="min-w-0 space-y-5 disabled:opacity-70">
            <section className="space-y-4 rounded-2xl border border-white/10 bg-[#141416] p-4 sm:p-5">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <h2 className="text-base font-semibold">{saved ? "Edit collection" : "Create a seasonal edit"}</h2>
                <label className="flex min-h-11 items-center gap-2 text-sm"><input type="checkbox" checked={form.enabled} onChange={event => update({ enabled: event.target.checked })} className="size-4 accent-[#c9b3ff]" /> Show on homepage</label>
              </div>
              <label className="block space-y-2 text-sm text-white/70"><span>Collection title</span><input required minLength={2} maxLength={80} value={form.title} onChange={event => update({ title: event.target.value })} placeholder="Christmas Special" className={inputClass} /></label>
              <label className="block space-y-2 text-sm text-white/70"><span>Short description</span><textarea rows={2} maxLength={240} value={form.description} onChange={event => update({ description: event.target.value })} placeholder="Warm, memorable fragrances for the festive season." className={inputClass} /></label>
              <div className="grid gap-4 sm:grid-cols-[1fr_150px]">
                <div>
                  <p className="mb-2 text-sm text-white/70">Section style</p>
                  <div className="flex flex-wrap gap-2">
                    {Object.entries(COLLECTION_THEMES).map(([key, style]) => (
                      <button key={key} type="button" aria-pressed={form.theme === key} onClick={() => update({ theme: key as HomepageCollection["theme"] })} className="inline-flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-3 text-xs aria-pressed:border-[#c9b3ff] aria-pressed:bg-[#c9b3ff]/10">
                        <span className="size-4 rounded-full border border-white/20" style={{ backgroundColor: style.background }} />{style.label}
                      </button>
                    ))}
                  </div>
                </div>
                <label className="block space-y-2 text-sm text-white/70"><span>Display order</span><input type="number" min={0} max={10000} required value={form.sortOrder} onChange={event => update({ sortOrder: Number(event.target.value) })} className={inputClass} /><small className="block text-xs text-white/40">Lower numbers appear first.</small></label>
              </div>
            </section>

            <section className="rounded-2xl border border-white/10 bg-[#141416] p-4 sm:p-5">
              <div className="mb-4 flex items-center justify-between gap-3"><h2 className="text-base font-semibold">Choose perfumes</h2><span className="text-xs text-white/55">{form.productIds.length} selected</span></div>
              {form.productIds.length > 0 && (
                <ol aria-label="Selected perfume order" className="mb-4 space-y-2">
                  {form.productIds.map((id, index) => (
                    <li key={id} className="flex items-center gap-2 rounded-xl border border-white/10 bg-black/15 p-2">
                      <span className="w-5 text-center text-xs text-white/40">{index + 1}</span>
                      <span className="min-w-0 flex-1 truncate text-sm">{selected[index]?.name ?? "Unavailable perfume"}</span>
                      <button type="button" aria-label={`Move ${selected[index]?.name ?? id} up`} disabled={index === 0} onClick={() => moveProduct(index, -1)} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-20"><ArrowUp className="size-4" /></button>
                      <button type="button" aria-label={`Move ${selected[index]?.name ?? id} down`} disabled={index === form.productIds.length - 1} onClick={() => moveProduct(index, 1)} className="grid size-9 shrink-0 place-items-center rounded-lg hover:bg-white/10 disabled:opacity-20"><ArrowDown className="size-4" /></button>
                      <button type="button" aria-label={`Remove ${selected[index]?.name ?? id}`} onClick={() => toggleProduct(id)} className="grid size-9 shrink-0 place-items-center rounded-lg text-white/50 hover:bg-red-400/10 hover:text-red-200"><X className="size-4" /></button>
                    </li>
                  ))}
                </ol>
              )}
              <label className="mb-3 flex min-h-11 items-center gap-2 rounded-xl border border-white/10 px-3"><Search className="size-4 shrink-0 text-white/40" /><input aria-label="Search perfumes" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search perfume name or gender" className="min-w-0 flex-1 bg-transparent text-sm outline-none" /></label>
              <div className="grid max-h-96 gap-2 overflow-y-auto overscroll-contain sm:grid-cols-2">
                {filteredProducts.map(product => (
                  <label key={product.id} className="flex cursor-pointer items-center gap-3 rounded-xl border border-white/10 p-2 has-checked:border-[#c9b3ff]/50 has-checked:bg-[#c9b3ff]/5">
                    <input type="checkbox" checked={form.productIds.includes(product.id)} onChange={() => toggleProduct(product.id)} className="size-4 shrink-0 accent-[#c9b3ff]" />
                    <ProductImage product={product} className="h-16 w-12 shrink-0 rounded-md" />
                    <span className="min-w-0"><b className="block truncate text-sm font-medium">{product.name}</b><span className="mt-1 block text-xs text-white/50">{product.gender} · {formatINR(product.price)}</span>{(product.badges?.soldOut || product.badges?.comingSoon) && <span className="mt-1 block text-xs text-amber-200/80">{product.badges.comingSoon ? "Coming soon" : "Sold out"} · hidden from shoppers</span>}</span>
                  </label>
                ))}
                {!filteredProducts.length && <p className="py-4 text-sm text-white/50">No perfumes match this search.</p>}
              </div>
            </section>

            <section aria-label="Collection style preview" className="overflow-hidden rounded-2xl border border-white/10">
              <div className="flex items-center gap-2 bg-[#141416] px-4 py-3 text-xs text-white/50"><Sparkles className="size-3.5" /> Style preview</div>
              <div className="p-5 text-[#24201a]" style={{ backgroundColor: theme.background }}>
                <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: theme.accent }}>The seasonal edit</p>
                <h3 className="font-serif text-3xl" style={{ color: "#24201a" }}>{form.title || "Your seasonal special"}</h3>
                <p className="mt-2 text-sm leading-relaxed text-[#6d655b]">{form.description || "Add a short introduction to your collection."}</p>
                <div className="mt-5 flex gap-3 overflow-hidden">
                  {selected.filter((product): product is Product => Boolean(product)).slice(0, 3).map(product => (
                    <div key={product.id} className="w-28 shrink-0 sm:w-36"><ProductImage product={product} className="aspect-[3/4] w-full rounded-lg" /><p className="mt-2 truncate text-sm font-medium">{product.name}</p></div>
                  ))}
                  {!form.productIds.length && <p className="rounded-xl border border-black/10 px-4 py-6 text-sm text-[#6d655b]">Choose perfumes to preview your edit.</p>}
                </div>
              </div>
            </section>
          </fieldset>
          <footer className="sticky bottom-2 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-white/10 bg-[#141416]/95 p-3 backdrop-blur">
            {saved?.enabled ? <Link href={`/collections/${saved.id}`} target="_blank" className="inline-flex min-h-11 items-center gap-2 px-2 text-sm text-white/65">View collection <ExternalLink className="size-3.5" /></Link> : <span className="px-2 text-xs text-white/45">Enable and save when the edit is ready.</span>}
            <button type="submit" disabled={saving} className="inline-flex min-h-11 items-center gap-2 rounded-xl bg-[#c9b3ff] px-5 text-sm font-semibold text-[#17131f] disabled:opacity-50"><Check className="size-4" />{saving ? "Saving…" : "Save collection"}</button>
          </footer>
        </form>
      </div>
    </div>
  );
}
