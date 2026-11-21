"use client";

import { useEffect, useRef, useState, type ReactNode } from "react";
import { Pause, Play } from "lucide-react";

export default function HomeReviewsCarousel({ children, duplicates, count }: {
  children: ReactNode;
  duplicates: ReactNode;
  count: number;
}) {
  const viewportRef = useRef<HTMLDivElement>(null);
  const groupRef = useRef<HTMLDivElement>(null);
  const interactionRef = useRef({ touching: false, hovering: false, focused: false, resumeAt: 0 });
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    const viewport = viewportRef.current;
    const group = groupRef.current;
    if (!viewport || !group || count < 2) return;

    const mobile = window.matchMedia("(max-width: 767px)");
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    let frame = 0;
    let previousTime = 0;
    let position = viewport.scrollLeft;
    let visible = true;
    const observer = new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; });
    observer.observe(viewport);

    function tick(time: number) {
      const elapsed = previousTime ? Math.min(time - previousTime, 64) : 0;
      previousTime = time;
      const interaction = interactionRef.current;
      if (visible && !document.hidden && !paused && !interaction.touching && !interaction.hovering &&
        !interaction.focused && time >= interaction.resumeAt) {
        // Both groups have the same width, including their trailing gap.
        const loopWidth = group!.offsetWidth;
        if (loopWidth > 0) {
          position = (position + elapsed * 0.025) % loopWidth;
          viewport!.scrollLeft = position;
        }
      } else {
        position = viewport!.scrollLeft;
      }
      frame = requestAnimationFrame(tick);
    }

    function updateAnimation() {
      cancelAnimationFrame(frame);
      previousTime = 0;
      position = viewport!.scrollLeft;
      if (mobile.matches && !reducedMotion.matches) frame = requestAnimationFrame(tick);
      if (!mobile.matches) viewport!.scrollLeft = 0;
    }
    const endTouch = () => {
      if (!interactionRef.current.touching) return;
      interactionRef.current.touching = false;
      interactionRef.current.resumeAt = performance.now() + 4000;
    };
    mobile.addEventListener("change", updateAnimation);
    reducedMotion.addEventListener("change", updateAnimation);
    window.addEventListener("pointerup", endTouch);
    window.addEventListener("pointercancel", endTouch);
    updateAnimation();
    return () => {
      cancelAnimationFrame(frame);
      observer.disconnect();
      mobile.removeEventListener("change", updateAnimation);
      reducedMotion.removeEventListener("change", updateAnimation);
      window.removeEventListener("pointerup", endTouch);
      window.removeEventListener("pointercancel", endTouch);
    };
  }, [paused, count]);

  return (
    <div>
      <div
        ref={viewportRef}
        className="home-review-viewport overflow-x-auto overscroll-x-contain pb-2 md:overflow-visible md:pb-0"
        role="region"
        aria-label="Customer reviews"
        aria-roledescription="carousel"
        onPointerDown={() => { interactionRef.current.touching = true; }}
        onMouseEnter={() => { interactionRef.current.hovering = window.matchMedia("(hover: hover)").matches; }}
        onMouseLeave={() => { interactionRef.current.hovering = false; }}
        onFocusCapture={() => { interactionRef.current.focused = true; }}
        onBlurCapture={event => {
          if (!event.currentTarget.contains(event.relatedTarget)) interactionRef.current.focused = false;
        }}
        onWheel={() => { interactionRef.current.resumeAt = performance.now() + 4000; }}
      >
        <div className="flex w-max md:block md:w-auto">
          <div ref={groupRef} className="flex gap-3 pr-3 md:grid md:grid-cols-2 md:gap-5 md:pr-0 xl:grid-cols-4">
            {children}
          </div>
          {count > 1 && <div aria-hidden="true" className="home-review-duplicates flex gap-3 pr-3 md:hidden">{duplicates}</div>}
        </div>
      </div>
      {count > 1 && <div className="mt-1 flex items-center justify-between text-[11px] text-muted-foreground md:hidden">
        <p>Swipe to explore</p>
        <button type="button" onClick={() => setPaused(!paused)} aria-label={paused ? "Play review animation" : "Pause review animation"} aria-pressed={paused} className="home-review-animation-control inline-flex min-h-11 items-center gap-1.5 px-2">
          {paused ? <Play size={12} /> : <Pause size={12} />}{paused ? "Play" : "Pause"}
        </button>
      </div>}
    </div>
  );
}
