"use client";

import Image from "next/image";

export default function AnimatedProductImage({ images, activeIndex, alt, sizes, containImages = [] }: {
  images: string[];
  activeIndex: number;
  alt: string;
  sizes: string;
  containImages?: string[];
}) {
  return <>
    {images.map((src, index) => <Image
      key={src}
      src={src}
      alt={index === activeIndex ? alt : ""}
      aria-hidden={index !== activeIndex}
      fill
      sizes={sizes}
      priority={index === 0}
      className={`${containImages.includes(src) ? "object-contain" : "object-cover"} transition-[opacity,transform] duration-700 ease-in-out motion-reduce:transition-none motion-reduce:transform-none ${index === activeIndex ? "scale-100 opacity-100" : "scale-[1.035] opacity-0"}`}
    />)}
  </>;
}
