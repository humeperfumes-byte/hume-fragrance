"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowLeft, ArrowRight, Play } from "lucide-react";

const videos = [
  {
    title: "Packed with care",
    caption: "The finishing touches before your fragrance leaves us.",
    src: "/videos/packing.mp4",
    poster: "/images/ritual/packing-poster.png",
    chapter: "The preparation",
  },
  {
    title: "Your first look",
    caption: "Open the box. Discover your next signature.",
    src: "/videos/perfume%20unboxing.mp4",
    poster: "/images/ritual/perfume-unboxing-poster.png",
    chapter: "The reveal",
  },
  {
    title: "The full experience",
    caption: "Every little detail, from the seal to the bottle.",
    src: "/videos/whole_unboxing.mp4",
    poster: "/images/ritual/whole-unboxing-poster.png",
    chapter: "The ritual",
  },
];

export default function HomeVideoCarouselSection() {
  const [activeIndex, setActiveIndex] = useState(0);
  const [isInView, setIsInView] = useState(false);
  const [playingIndex, setPlayingIndex] = useState<number | null>(null);
  const sectionRef = useRef<HTMLElement>(null);
  const trackRef = useRef<HTMLDivElement>(null);
  const cardRefs = useRef<Array<HTMLElement | null>>([]);
  const videoRefs = useRef<Array<HTMLVideoElement | null>>([]);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;
    const observer = new IntersectionObserver(([entry]) => setIsInView(entry.isIntersecting), { threshold: 0.15 });
    observer.observe(section);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const reducedMotion = window.matchMedia("(prefers-reduced-motion: reduce)");
    const updatePlayback = () => {
      videoRefs.current.forEach((video, index) => {
        if (!video) return;
        if (index === activeIndex && isInView && !document.hidden) {
          if (!reducedMotion.matches) void video.play().catch(() => undefined);
        } else {
          video.pause();
        }
      });
    };
    const handleMotionChange = () => {
      if (reducedMotion.matches) videoRefs.current.forEach(video => video?.pause());
      else updatePlayback();
    };
    updatePlayback();
    document.addEventListener("visibilitychange", updatePlayback);
    reducedMotion.addEventListener("change", handleMotionChange);
    return () => {
      document.removeEventListener("visibilitychange", updatePlayback);
      reducedMotion.removeEventListener("change", handleMotionChange);
    };
  }, [activeIndex, isInView]);

  const goTo = (index: number) => {
    const next = (index + videos.length) % videos.length;
    setActiveIndex(next);
    const track = trackRef.current;
    const card = cardRefs.current[next];
    if (track && card && track.scrollWidth > track.clientWidth + 1) {
      track.scrollTo({
        left: card.getBoundingClientRect().left - track.getBoundingClientRect().left + track.scrollLeft - 16,
        behavior: window.matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth",
      });
    }
  };

  const watch = (index: number) => {
    goTo(index);
    const video = videoRefs.current[index];
    if (video) void video.play().catch(() => undefined);
  };

  return (
    <section ref={sectionRef} id="hume-in-motion" aria-labelledby="hume-motion-title" className="overflow-hidden border-y border-[#e7e0d5]/70 bg-[#f8f6f1] py-9 md:py-16">
      <div className="container-luxury">
        <div className="mb-6 flex flex-col justify-between gap-3 md:mb-9 md:flex-row md:items-end md:gap-8">
          <div>
            <p className="text-[9px] font-medium uppercase tracking-[0.24em] text-[#8b7551]">HUME in motion</p>
            <h2 id="hume-motion-title" className="mt-2 font-serif text-[32px] font-light italic leading-tight tracking-tight text-[#211d17] md:text-5xl">See the ritual</h2>
          </div>
          <p className="max-w-sm text-xs font-light leading-relaxed text-muted-foreground md:text-sm">A closer look at the care, the unboxing, and the little details that make it HUME.</p>
        </div>

        <div
          ref={trackRef}
          role="region"
          aria-label="HUME films"
          tabIndex={0}
          onScroll={() => {
            const track = trackRef.current;
            if (!track || track.scrollWidth <= track.clientWidth + 1) return;
            const trackBounds = track.getBoundingClientRect();
            const center = trackBounds.left + trackBounds.width / 2;
            let closest = 0;
            let distance = Infinity;
            cardRefs.current.forEach((card, index) => {
              if (!card) return;
              const nextDistance = Math.abs(card.getBoundingClientRect().left + card.clientWidth / 2 - center);
              if (nextDistance < distance) { distance = nextDistance; closest = index; }
            });
            setActiveIndex(closest);
          }}
          onKeyDown={event => {
            if (event.target !== event.currentTarget) return;
            if (event.key === "ArrowRight" || event.key === "ArrowLeft") {
              event.preventDefault();
              goTo(activeIndex + (event.key === "ArrowRight" ? 1 : -1));
            }
          }}
          className="relative -mx-4 flex snap-x snap-mandatory gap-4 overflow-x-auto overscroll-x-contain px-4 pb-2 scrollbar-none focus-visible:outline-2 focus-visible:outline-[#a58c60] sm:-mx-6 sm:px-6 md:mx-0 md:grid md:grid-cols-3 md:gap-6 md:overflow-visible md:px-0"
        >
          {videos.map((video, index) => (
            <article key={video.src} ref={node => { cardRefs.current[index] = node; }} className="w-[78%] min-w-0 shrink-0 snap-center sm:w-[58%] md:w-auto">
              <div className={`relative aspect-[4/3] overflow-hidden rounded-[20px] border bg-[#e9e4db] transition-colors duration-300 ${activeIndex === index ? "border-[#b49b70]/50" : "border-black/[0.06]"}`}>
                <video
                  ref={node => { videoRefs.current[index] = node; }}
                  src={video.src}
                  poster={video.poster}
                  aria-label={video.title}
                  className="h-full w-full object-contain"
                  controls
                  playsInline
                  muted
                  preload={isInView ? "metadata" : "none"}
                  onPlay={() => {
                    videoRefs.current.forEach((other, otherIndex) => { if (otherIndex !== index) other?.pause(); });
                    setActiveIndex(index);
                    setPlayingIndex(index);
                  }}
                  onPause={() => setPlayingIndex(current => current === index ? null : current)}
                  onEnded={() => {
                    setPlayingIndex(current => current === index ? null : current);
                    if (index === activeIndex && isInView && !window.matchMedia("(prefers-reduced-motion: reduce)").matches) goTo(index + 1);
                  }}
                />
                <span className="pointer-events-none absolute left-3 top-3 rounded-full border border-white/40 bg-[#fbf8f0]/95 px-3 py-1.5 text-[9px] uppercase tracking-[0.14em] text-[#796344]">0{index + 1} / {video.chapter}</span>
              </div>
              <div className="px-0.5 pb-1 pt-4">
                <div className="flex items-start justify-between gap-3">
                  <h3 className="font-serif text-[21px] font-light leading-tight text-[#211d17] md:text-2xl">{video.title}</h3>
                  <button type="button" onClick={() => {
                    if (playingIndex === index) videoRefs.current[index]?.pause();
                    else watch(index);
                  }} aria-label={`${playingIndex === index ? "Pause" : "Play"} ${video.title}`} className="-mt-1 inline-flex min-h-11 shrink-0 items-center gap-1.5 text-[9px] uppercase tracking-[0.12em] text-[#8b7551] hover:text-foreground focus-visible:outline-2 focus-visible:outline-[#a58c60]">
                    {playingIndex === index ? <span aria-hidden="true" className="text-xs">Ⅱ</span> : <Play aria-hidden="true" size={11} />}{playingIndex === index ? "Pause" : "Watch"}
                  </button>
                </div>
                <p className="mt-1 text-[11px] font-light leading-relaxed text-muted-foreground md:text-xs">{video.caption}</p>
              </div>
            </article>
          ))}
        </div>

        <div className="mt-4 flex items-center justify-between border-t border-[#ddd3c1]/70 pt-3 md:hidden">
          <p className="text-[10px] uppercase tracking-[0.16em] text-[#9a896e]">0{activeIndex + 1}<span className="mx-2 text-[#c7bcaa]">/</span>0{videos.length}</p>
          <div className="flex gap-2">
            <button type="button" onClick={() => goTo(activeIndex - 1)} aria-label="Previous HUME film" className="flex size-11 items-center justify-center rounded-full border border-[#d9cfbd] text-[#796344] transition-colors hover:bg-white"><ArrowLeft size={16} /></button>
            <button type="button" onClick={() => goTo(activeIndex + 1)} aria-label="Next HUME film" className="flex size-11 items-center justify-center rounded-full border border-[#d9cfbd] text-[#796344] transition-colors hover:bg-white"><ArrowRight size={16} /></button>
          </div>
        </div>
      </div>
    </section>
  );
}
