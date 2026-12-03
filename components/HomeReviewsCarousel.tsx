"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";

function ReviewRow({ children, duplicates, reverse, paused }: {
  children: ReactNode[]; duplicates: ReactNode[]; reverse: boolean; paused: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const interaction = useRef({ dragging: false, pointerId: null as number | null, startX: 0 });
  useEffect(() => {
    const viewport = viewportRef.current, group = groupRef.current;
    if (!viewport || !group || children.length < 2) return;
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0, previousTime = 0, position = viewport.scrollLeft, visible = false;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(viewport);
    function tick(time: number) {
      const elapsed = previousTime ? Math.min(time - previousTime, 64) : 0;
      previousTime = time;
      const state = interaction.current;
      const width = group!.offsetWidth;
      if (visible && !document.hidden && !paused && !state.dragging && width > 0) {
        position = ((position + elapsed * (reverse ? -0.025 : 0.025)) % width + width) % width;
        viewport!.scrollLeft = position;
      } else position = viewport!.scrollLeft;
      frame = requestAnimationFrame(tick);
    }
    function updateAnimation() {
      cancelAnimationFrame(frame); previousTime = 0; position = viewport!.scrollLeft;
      if (!reducedMotion.matches) frame = requestAnimationFrame(tick);
    }
    const trackManualScroll = () => {
      position = viewport!.scrollLeft;
    };
    const trackDrag = (event: PointerEvent) => {
      const state = interaction.current;
      if (state.pointerId === event.pointerId && Math.abs(event.clientX - state.startX) > 8) state.dragging = true;
    };
    const endDrag = (event: PointerEvent) => {
      if (interaction.current.pointerId !== event.pointerId) return;
      interaction.current.dragging = false;
      interaction.current.pointerId = null;
      position = viewport!.scrollLeft;
    };
    reducedMotion.addEventListener("change", updateAnimation);
    viewport.addEventListener("scroll", trackManualScroll, { passive: true });
    window.addEventListener("pointermove", trackDrag, { passive: true });
    window.addEventListener("pointerup", endDrag);
    window.addEventListener("pointercancel", endDrag);
    updateAnimation();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); reducedMotion.removeEventListener("change", updateAnimation); viewport.removeEventListener("scroll", trackManualScroll); window.removeEventListener("pointermove", trackDrag); window.removeEventListener("pointerup", endDrag); window.removeEventListener("pointercancel", endDrag); };
  }, [paused, reverse, children.length]);
  return <div ref={viewportRef} className="home-review-viewport overflow-x-auto overscroll-x-contain" role="region" aria-label={reverse ? "Customer reviews, second row" : "Customer reviews, first row"}
    onPointerDown={event => { interaction.current.pointerId = event.pointerId; interaction.current.startX = event.clientX; interaction.current.dragging = false; }}>
    <div className="flex w-max">
      <div ref={groupRef} className="flex gap-3 pr-3">{children}</div>
      {children.length > 1 && <div aria-hidden="true" className="home-review-duplicates flex gap-3 pr-3">{duplicates}</div>}
    </div>
  </div>;
}

export default function HomeReviewsCarousel({ children, duplicates, count }: {
  children: ReactNode; duplicates: ReactNode; count: number;
}) {
  const [paused, setPaused] = useState(false);
  const [page, setPage] = useState(0);
  const cards = Children.toArray(children), copies = Children.toArray(duplicates);
  const pages = Math.max(1, Math.ceil(cards.length / 8));
  const currentPage = Math.min(page, pages - 1);
  return <div>
    <div className="space-y-3 md:hidden">
      {[0, 1].map(row => {
        const rowCards = cards.filter((_, index) => index % 2 === row);
        return rowCards.length > 0 && <ReviewRow key={row} reverse={row === 1} paused={paused} duplicates={copies.filter((_, index) => index % 2 === row)}>{rowCards}</ReviewRow>;
      })}
    </div>
    <div className="hidden md:block">
      <div className="grid grid-cols-2 gap-5 xl:grid-cols-4" aria-label="Customer reviews" aria-live="polite">{cards.slice(currentPage * 8, currentPage * 8 + 8)}</div>
      {pages > 1 && <nav aria-label="Review pages" className="mt-4 flex items-center justify-center gap-4 text-xs text-muted-foreground">
        <button type="button" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="min-h-11 px-3 disabled:opacity-30">Previous reviews</button>
        <span>{currentPage * 8 + 1}–{Math.min(cards.length, (currentPage + 1) * 8)} of {count}</span>
        <button type="button" disabled={currentPage === pages - 1} onClick={() => setPage(currentPage + 1)} className="min-h-11 px-3 disabled:opacity-30">Next reviews</button>
      </nav>}
    </div>
    {count > 2 && <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground md:hidden">
      <p>Swipe to explore</p>
      <button type="button" onClick={() => setPaused(value => !value)} aria-label={paused ? "Play review animation" : "Pause review animation"} aria-pressed={paused} className="home-review-animation-control inline-flex min-h-11 items-center gap-1.5 px-2">
        {paused ? <Play size={12} /> : <Pause size={12} />}{paused ? "Play" : "Pause"}
      </button>
    </div>}
  </div>;
}
