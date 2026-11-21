"use client";

import Link from "next/link";
import { Children, useCallback, useEffect, useRef, useState, type PointerEvent, type ReactNode } from "react";
import { ArrowLeft, ArrowRight } from "lucide-react";

export default function HomeProductSlider({
  children,
  title,
  id,
  href,
  description,
  eyebrow,
  accent,
}: {
  children: ReactNode;
  title: string;
  id: string;
  href: string;
  description?: string;
  eyebrow?: string;
  accent?: string;
}) {
  const cards = Children.toArray(children);
  const trackRef = useRef<HTMLDivElement>(null);
  const dragRef = useRef<{ pointerId: number; startX: number; scrollLeft: number; moved: boolean } | null>(null);
  const suppressClickRef = useRef(false);
  const [dragging, setDragging] = useState(false);
  const [position, setPosition] = useState({ left: 0, maximum: 0 });

  const updatePosition = useCallback(() => {
    const track = trackRef.current;
    if (!track) return;
    setPosition({
      left: track.scrollLeft,
      maximum: Math.max(0, track.scrollWidth - track.clientWidth),
    });
  }, []);

  useEffect(() => {
    const track = trackRef.current;
    if (!track) return;
    const frame = requestAnimationFrame(updatePosition);
    const observer = new ResizeObserver(updatePosition);
    observer.observe(track);
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
    };
  }, [updatePosition, cards.length]);

  const beginDrag = (event: PointerEvent<HTMLDivElement>) => {
    if (event.pointerType !== "mouse" || event.button !== 0) return;
    suppressClickRef.current = false;
    if ((event.target as HTMLElement).closest("button, input, textarea, select")) return;
    dragRef.current = {
      pointerId: event.pointerId,
      startX: event.clientX,
      scrollLeft: event.currentTarget.scrollLeft,
      moved: false,
    };
  };

  const moveDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    const distance = event.clientX - drag.startX;
    if (!drag.moved && Math.abs(distance) < 6) return;
    if (!drag.moved) {
      drag.moved = true;
      event.currentTarget.setPointerCapture(event.pointerId);
      event.currentTarget.style.scrollSnapType = "none";
      event.currentTarget.style.scrollBehavior = "auto";
      setDragging(true);
    }
    event.preventDefault();
    event.currentTarget.scrollLeft = drag.scrollLeft - distance;
  };

  const finishDrag = (event: PointerEvent<HTMLDivElement>) => {
    const drag = dragRef.current;
    if (!drag || event.pointerId !== drag.pointerId) return;
    suppressClickRef.current = drag.moved;
    dragRef.current = null;
    event.currentTarget.style.scrollSnapType = "";
    event.currentTarget.style.scrollBehavior = "";
    if (event.currentTarget.hasPointerCapture(event.pointerId)) {
      event.currentTarget.releasePointerCapture(event.pointerId);
    }
    setDragging(false);
  };

  const scroll = (direction: number) => {
    const track = trackRef.current;
    if (!track) return;
    track.scrollBy({
      left: direction * track.clientWidth * 0.9,
      behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "instant" : "smooth",
    });
  };

  if (!cards.length) return null;

  const headingId = id;
  const trackId = `${headingId}-slider`;
  const slideClassName = "w-[70%] shrink-0 snap-start sm:w-[46%] lg:w-[31%] xl:w-[28%]";
  const progress = position.maximum > 0
    ? Math.min(100, Math.max(0, position.left) / position.maximum * 100)
    : 100;

  return (
    <section aria-labelledby={headingId} className="pb-3 pt-12 md:pb-10 md:pt-20">
      <div className="container-luxury">
        <div className="mb-6 flex flex-wrap items-center justify-between gap-3 md:mb-8">
          <div className="min-w-0">
            {eyebrow && <p className="mb-2 text-[10px] font-semibold uppercase tracking-[0.2em]" style={{ color: accent }}>{eyebrow}</p>}
            <h2 id={headingId} className="font-serif text-3xl font-light italic md:text-5xl">
              {title}
            </h2>
            {description && <p className="mt-2 max-w-xl text-sm leading-relaxed text-muted-foreground">{description}</p>}
          </div>
          <Link
            href={href}
            className="inline-flex min-h-11 items-center border-b border-border text-[11px] uppercase tracking-[0.18em] text-muted-foreground hover:text-foreground"
          >
            See all
          </Link>
        </div>
        <div
          id={trackId}
          ref={trackRef}
          role="region"
          aria-roledescription="carousel"
          aria-label={`${title} — swipe or drag to browse`}
          tabIndex={0}
          onScroll={updatePosition}
          onPointerDown={beginDrag}
          onPointerMove={moveDrag}
          onPointerUp={finishDrag}
          onPointerCancel={finishDrag}
          onLostPointerCapture={finishDrag}
          onDragStart={event => event.preventDefault()}
          onClickCapture={event => {
            if (suppressClickRef.current) {
              event.preventDefault();
              event.stopPropagation();
              suppressClickRef.current = false;
            }
          }}
          onKeyDown={event => {
            if (event.target !== event.currentTarget) return;
            if (event.key === "ArrowLeft" || event.key === "ArrowRight") {
              event.preventDefault();
              scroll(event.key === "ArrowLeft" ? -1 : 1);
            }
          }}
          className={`flex touch-auto select-none snap-x snap-proximity gap-3 overflow-x-auto overscroll-x-contain pb-3 scrollbar-none focus-visible:outline-2 focus-visible:outline-offset-2 motion-safe:scroll-smooth sm:gap-4 ${dragging ? "cursor-grabbing" : "cursor-grab"}`}
        >
          {Children.map(cards, card => (
            <div role="group" aria-roledescription="slide" className={slideClassName}>
              {card}
            </div>
          ))}
          <div role="group" aria-roledescription="slide" aria-label={`See all ${title}`} className={slideClassName}>
            <Link href={href} aria-label={`See all ${title}`} className="group flex h-full flex-col outline-offset-4 focus-visible:outline-2 focus-visible:outline-foreground">
              <div className="relative mb-4 flex aspect-[3/4] w-full flex-col items-center justify-center overflow-hidden border border-[#d9cfbc]/60 bg-[radial-gradient(ellipse_at_top,#fffdf8,#eee7da)] px-6 text-center shadow-[0_12px_30px_rgba(12,14,18,0.08)] sm:mb-5">
                <span className="absolute inset-4 border border-[#baa57e]/25 transition-colors group-hover:border-[#baa57e]/60" aria-hidden="true" />
                <span className="absolute top-8 text-[10px] uppercase tracking-[0.35em] text-[#8b7551]">HUME</span>
                <span className="mb-5 flex size-16 items-center justify-center rounded-full border border-[#bba783]/50 bg-white/50 text-[#796344] transition duration-300 group-hover:translate-x-1 group-hover:bg-[#191713] group-hover:text-white motion-reduce:transform-none">
                  <ArrowRight aria-hidden="true" className="size-6" strokeWidth={1.25} />
                </span>
                <span className="font-serif text-4xl font-light text-[#191713]">See all</span>
                <span className="mt-3 text-[10px] uppercase leading-relaxed tracking-[0.18em] text-[#8b7551]">Find your next signature</span>
              </div>
              <div className="flex flex-1 flex-col">
                <p className="mb-3 text-[9px] uppercase tracking-[0.2em] text-muted-foreground sm:text-[10px]">The full collection</p>
                <p className="font-serif text-xl font-light sm:text-2xl">{title}</p>
                <p className="mt-1 text-xs italic text-muted-foreground sm:text-sm">More scents to discover</p>
                <span className="mt-auto inline-flex min-h-11 items-center gap-2 pt-4 text-[11px] uppercase tracking-[0.16em] text-foreground">
                  Explore collection<ArrowRight aria-hidden="true" className="size-4" />
                </span>
              </div>
            </Link>
          </div>
        </div>
        <div className="mt-3 flex items-center gap-4">
          <button type="button" aria-label={`Previous fragrances in ${title}`} aria-controls={trackId} disabled={position.left <= 1} onClick={() => scroll(-1)} className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border hover:bg-secondary disabled:opacity-30">
            <ArrowLeft aria-hidden="true" className="size-4" />
          </button>
          <div className="flex min-w-0 flex-1 flex-col items-center gap-2">
            <p className="text-xs text-muted-foreground">{cards.length} fragrances</p>
            <div role="progressbar" aria-label={`${title} browsing position`} aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(progress)} className="h-0.5 w-full overflow-hidden rounded-full bg-border">
              <div className="h-full min-w-2 bg-foreground" style={{ width: `${progress}%` }} />
            </div>
          </div>
          <button type="button" aria-label={`Next fragrances in ${title}`} aria-controls={trackId} disabled={position.left >= position.maximum - 1} onClick={() => scroll(1)} className="flex size-11 shrink-0 items-center justify-center rounded-full border border-border hover:bg-secondary disabled:opacity-30">
            <ArrowRight aria-hidden="true" className="size-4" />
          </button>
        </div>
      </div>
    </section>
  );
}
