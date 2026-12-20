import Image from "next/image";
import Link from "next/link";
import { Wind } from "lucide-react";
import type { SpacesProduct } from "@/lib/spaces";
import SpacesProductInterest from "./SpacesProductInterest";

export default function SpacesProductCard({ product }: { product: SpacesProduct }) {
  const productHref = `/spaces/products/${product.id}`;

  return <article className="group flex h-full flex-col border border-black/10 bg-[#FAF8F5] transition-all duration-300 hover:border-black/30 hover:shadow-[0_12px_36px_rgba(0,0,0,0.06)]">
    <Link href={productHref} aria-label={`View ${product.name}`} className="block overflow-hidden">
      <div className="relative aspect-[4/3] w-full overflow-hidden bg-[#EFECE6] sm:aspect-[4/5]"><Image src={product.image} alt={product.name} fill sizes="(max-width: 640px) 100vw, (max-width: 1024px) 50vw, 25vw" className="object-cover transition-transform duration-700 md:group-hover:scale-105" /><div className="absolute bottom-2.5 left-2.5 z-10 sm:bottom-3 sm:left-3"><span className="inline-flex items-center gap-1.5 rounded-md bg-black/60 px-2 py-1 text-[9px] font-medium uppercase tracking-[0.12em] text-white/90 backdrop-blur-md sm:px-2.5"><Wind size={11} className="text-amber-300" /> {product.coverage}</span></div></div>
    </Link>
    <div className="flex flex-1 flex-col p-4 sm:p-6">
      <Link href={productHref} className="block"><span className="text-[10px] font-semibold uppercase tracking-[0.18em] text-black/50 sm:tracking-[0.2em]">{product.categoryLabel} · {product.size}</span><h3 className="mt-1.5 font-serif text-xl font-light leading-snug text-[#171713] sm:mt-2 sm:text-2xl">{product.name}</h3><p className="mt-1 line-clamp-2 text-xs leading-relaxed text-black/60">{product.description}</p></Link>
      <div className="mt-auto flex flex-wrap items-center justify-between gap-3 pt-4 sm:pt-6"><div><span className="text-lg font-light tracking-tight text-[#171713] sm:text-xl">{product.price === null ? "Price on enquiry" : `₹${product.price.toLocaleString("en-IN")} INR`}</span>{product.originalPrice && <span className="ml-2 text-xs text-black/40 line-through">₹{product.originalPrice.toLocaleString("en-IN")}</span>}</div><SpacesProductInterest product={product} /></div>
    </div>
  </article>;
}
