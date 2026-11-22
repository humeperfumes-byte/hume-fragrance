"use client";

import { Children, useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";

function ReviewRow({ children, duplicates, reverse, paused }: {
  children: ReactNode[]; duplicates: ReactNode[]; reverse: boolean; paused: boolean;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const interaction = useRef({ touching: false, hovering: false, focused: false, resumeAt: 0 });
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
      if (visible && !document.hidden && !paused && !state.touching && !state.hovering && !state.focused && time >= state.resumeAt && width > 0) {
        position = ((position + elapsed * (reverse ? -0.025 : 0.025)) % width + width) % width;
        viewport!.scrollLeft = position;
      } else position = viewport!.scrollLeft;
      frame = requestAnimationFrame(tick);
    }
    function updateAnimation() {
      cancelAnimationFrame(frame); previousTime = 0; position = viewport!.scrollLeft;
      if (!reducedMotion.matches) frame = requestAnimationFrame(tick);
    }
    const endTouch = () => {
      if (!interaction.current.touching) return;
      interaction.current.touching = false;
      interaction.current.resumeAt = performance.now() + 4000;
    };
    reducedMotion.addEventListener("change", updateAnimation);
    window.addEventListener("pointerup", endTouch);
    window.addEventListener("pointercancel", endTouch);
    updateAnimation();
    return () => { cancelAnimationFrame(frame); observer.disconnect(); reducedMotion.removeEventListener("change", updateAnimation); window.removeEventListener("pointerup", endTouch); window.removeEventListener("pointercancel", endTouch); };
  }, [paused, reverse, children.length]);
  return <div ref={viewportRef} className="home-review-viewport overflow-x-auto overscroll-x-contain" role="region" aria-label={reverse ? "Customer reviews, second row" : "Customer reviews, first row"}
    onPointerDown={() => { interaction.current.touching = true; }}
    onMouseEnter={() => { interaction.current.hovering = window.matchMedia("(hover: hover)").matches; }}
    onMouseLeave={() => { interaction.current.hovering = false; }}
    onFocusCapture={() => { interaction.current.focused = true; }}
    onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget)) interaction.current.focused = false; }}
    onWheel={() => { interaction.current.resumeAt = performance.now() + 4000; }}>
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
  const cards = Children.toArray(children), copies = Children.toArray(duplicates);
  return <div>
    <div className="space-y-3 md:hidden">
      {[0, 1].map(row => {
        const rowCards = cards.filter((_, index) => index % 2 === row);
        return rowCards.length > 0 && <ReviewRow key={row} reverse={row === 1} paused={paused} duplicates={copies.filter((_, index) => index % 2 === row)}>{rowCards}</ReviewRow>;
      })}
    </div>
    <div className="hidden md:grid md:grid-cols-2 md:gap-5 xl:grid-cols-4">{children}</div>
    {count > 2 && <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground md:hidden">
      <p>Swipe to explore</p>
      <button type="button" onClick={() => setPaused(value => !value)} aria-label={paused ? "Play review animation" : "Pause review animation"} aria-pressed={paused} className="home-review-animation-control inline-flex min-h-11 items-center gap-1.5 px-2">
        {paused ? <Play size={12} /> : <Pause size={12} />}{paused ? "Play" : "Pause"}
      </button>
    </div>}
  </div>;
}
