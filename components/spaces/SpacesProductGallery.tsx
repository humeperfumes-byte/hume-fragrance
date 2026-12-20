"use client";

import Image from "next/image";
import { useState } from "react";
import { Wind } from "lucide-react";
import type { SpacesProduct } from "@/lib/spaces";

export default function SpacesProductGallery({ product }: { product: SpacesProduct }) {
  const images = [product.image, ...(product.gallery ?? [])];
  const [selected, setSelected] = useState(0);
  const badgeText = product.badges?.bestSeller
    ? "Best Seller"
    : product.badges?.newLaunch
    ? "New Launch"
    : null;

  return (
    <div>
      <div className="relative aspect-[4/3] overflow-hidden border border-black/10 bg-[#e7e0d4] sm:aspect-square">
        <Image
          src={images[selected]}
          alt={`${product.name} — image ${selected + 1}`}
          fill
          priority={selected === 0}
          sizes="(max-width: 768px) 100vw, 50vw"
          className="object-contain"
        />
        {badgeText && (
          <div className="absolute left-3 top-3 bg-[#19231e] px-2.5 py-1 text-[9px] font-semibold uppercase tracking-[.2em] text-[#e8d5b3] sm:left-4 sm:top-4 sm:px-3 sm:py-1.5 sm:text-[10px]">
            {badgeText}
          </div>
        )}
        {selected === 0 && (
          <div className="absolute bottom-3 left-3 bg-black/70 px-2.5 py-1.5 text-[9px] font-semibold uppercase tracking-[.16em] text-white backdrop-blur-sm sm:bottom-4 sm:left-4 sm:px-3 sm:py-2 sm:text-[10px] sm:tracking-[.18em]">
            <Wind size={12} className="mr-1.5 inline text-[#d6b273] sm:mr-2" /> {product.coverage}
          </div>
        )}
        {images.length > 1 && (
          <div className="absolute bottom-3 right-3 bg-black/55 px-2 py-1 font-mono text-[9px] tracking-[.14em] text-white/90 backdrop-blur-sm sm:bottom-4 sm:right-4 sm:px-2.5 sm:text-[10px]">
            {selected + 1} / {images.length}
          </div>
        )}
      </div>
      {images.length > 1 && (
        <div className="mt-2.5 flex gap-2 overflow-x-auto pb-1 sm:mt-3 sm:gap-3" aria-label="Product images">
          {images.map((src, index) => (
            <button
              key={src}
              type="button"
              aria-label={`Show product image ${index + 1}`}
              aria-pressed={selected === index}
              onClick={() => setSelected(index)}
              className={`relative h-16 w-16 shrink-0 overflow-hidden border-2 bg-[#e7e0d4] transition sm:h-20 sm:w-20 ${
                selected === index
                  ? "border-[#19231e] opacity-100"
                  : "border-transparent opacity-65 hover:opacity-100"
              }`}
            >
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
