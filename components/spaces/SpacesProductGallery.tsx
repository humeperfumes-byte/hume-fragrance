"use client";

import Image from "next/image";
import { useState } from "react";
import { Wind } from "lucide-react";
import type { SpacesProduct } from "@/lib/spaces";

export default function SpacesProductGallery({ product }: { product: SpacesProduct }) {
  const images = [product.image, ...(product.gallery ?? [])];
  const [selected, setSelected] = useState(0);

  return (
    <div>
      <div className="relative aspect-square overflow-hidden bg-[#e7e0d4]">
        <Image src={images[selected]} alt={`${product.name} — image ${selected + 1}`} fill priority={selected === 0} sizes="(max-width: 768px) 100vw, 50vw" className="object-contain" />
        {selected === 0 && <div className="absolute bottom-5 left-5 bg-black/65 px-3 py-2 text-[10px] font-semibold uppercase tracking-[.18em] text-white"><Wind size={13} className="mr-2 inline text-[#d6b273]" /> {product.coverage}</div>}
      </div>
      {images.length > 1 && (
        <div className="mt-3 flex gap-3" aria-label="Product images">
          {images.map((src, index) => (
            <button key={src} type="button" aria-label={`Show product image ${index + 1}`} aria-pressed={selected === index} onClick={() => setSelected(index)} className={`relative h-20 w-20 overflow-hidden border-2 ${selected === index ? "border-[#19231e]" : "border-transparent"}`}>
              <Image src={src} alt="" fill sizes="80px" className="object-cover" />
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
