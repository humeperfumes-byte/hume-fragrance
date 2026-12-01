"use client";

import { useEffect, useRef, useState } from "react";
import * as Dialog from "@radix-ui/react-dialog";
import { ArrowLeft, ArrowRight, Pause, Play, X } from "lucide-react";
import { motionImage, motionVideo, groupMotionItems, type MotionMedia } from "@/lib/motion-media";

function PreviewFilm({ item, running }: { item: MotionMedia; running: boolean }) {
 const ref = useRef<HTMLVideoElement>(null);
 useEffect(() => {
  const element = ref.current; if (!element) return;
  if (running) void element.play().catch(() => undefined);
  else element.pause();
  return () => element.pause();
 }, [running]);
 return <video ref={ref} src={motionVideo(item.url, 480)} poster={motionImage(item.poster, 480)} muted playsInline loop preload="none" className="h-full w-full object-cover"/>;
}

function MotionOrbit({items, title, groupId}: {items:MotionMedia[]; title:string; groupId:string}) {
 const [visible, setVisible] = useState(false);
 const [paused, setPaused] = useState(false);
 const [restrained, setRestrained] = useState(true);
 const [pageVisible, setPageVisible] = useState(true);
 const [focused, setFocused] = useState(false);
 const [front, setFront] = useState(0);
 const [modal, setModal] = useState<number | null>(null);
 const section = useRef<HTMLElement>(null);
 const stage = useRef<HTMLDivElement>(null);
 const cards = useRef<(HTMLButtonElement | null)[]>([]);
 const phase = useRef(0);
 const drag = useRef<{ x: number; phase: number; moved: boolean } | null>(null);
 const suppressClick = useRef(false);
 const opener = useRef<HTMLButtonElement | null>(null);
 const count = items.length > 1 ? Math.max(6, items.length) : 1;
 const running = visible && pageVisible && !paused && !restrained && !focused && modal === null;

 useEffect(() => {
  const preference = window.matchMedia("(prefers-reduced-motion: reduce)");
  const connection = (navigator as Navigator & {connection?: {saveData?:boolean;effectiveType?:string;addEventListener?:(event:string,listener:()=>void)=>void;removeEventListener?:(event:string,listener:()=>void)=>void}}).connection;
  const update = () => setRestrained(preference.matches || Boolean(connection?.saveData) || /(^|-)2g$/.test(connection?.effectiveType || ""));
  const visibility = () => setPageVisible(!document.hidden);
  update(); visibility();
  preference.addEventListener("change", update); connection?.addEventListener?.("change", update); document.addEventListener("visibilitychange", visibility);
  return () => { preference.removeEventListener("change", update); connection?.removeEventListener?.("change", update); document.removeEventListener("visibilitychange", visibility); };
 }, []);

 useEffect(() => {
  const element = section.current; if (!element) return;
  const observer = new IntersectionObserver(([entry]) => setVisible(entry.isIntersecting), { threshold: 0.1 });
  observer.observe(element); return () => observer.disconnect();
 }, [items.length]);

 useEffect(() => {
  const element = stage.current; if (!element || restrained || !items.length) return;
  let frame = 0; let last = 0; let width = element.clientWidth; let height = element.clientHeight;
  const resize = new ResizeObserver(entries => { width = entries[0].contentRect.width; height = entries[0].contentRect.height; });
  resize.observe(element);
  const draw = (now: number) => {
   if (last && running && !drag.current) phase.current += Math.min(now - last, 40) * 0.00012;
   last = now;
   // Keep the complete ellipse inside the stage, including the largest front card.
   const cardWidth = Math.min(width < 640 ? 98 : width < 1024 ? 190 : 165, width * (width < 640 ? 0.22 : width < 1024 ? 0.145 : 0.125));
   const maxScale = 1.04;
   const gutter = width < 640 ? 8 : 20;
   const availableX = Math.max(0, width / 2 - cardWidth * maxScale / 2 - gutter);
   const availableY = Math.max(0, height / 2 - cardWidth * 4 / 3 * maxScale / 2 - 20);
   // Keep the rising diagonal formation from the reference throughout the loop.
   const tilt = -0.58 + Math.sin(phase.current * 0.25) * 0.045;
   const rawRadiusX = availableX;
   // Give the oval a real opening rather than compressing it into a diagonal line.
   const rawRadiusY = rawRadiusX * 0.48;
   const extentX = Math.hypot(rawRadiusX * Math.cos(tilt), rawRadiusY * Math.sin(tilt));
   const extentY = Math.hypot(rawRadiusX * Math.sin(tilt), rawRadiusY * Math.cos(tilt));
   // Fit each projected axis separately so a short stage cannot shrink the ring's width.
   const stretchX = availableX / Math.max(1, extentX);
   const stretchY = availableY / Math.max(1, extentY);
   const radiusX = rawRadiusX;
   const radiusY = rawRadiusY;
   let nearest = 0; let bestDepth = -1;
   cards.current.slice(0, count).forEach((card, index) => {
    if (!card) return;
    const angle = phase.current + index * Math.PI * 2 / count;
    const depth = (Math.cos(angle) + 1) / 2;
    const x = Math.sin(angle) * radiusX;
    const y = Math.cos(angle) * radiusY;
    const tiltedX = (x * Math.cos(tilt) - y * Math.sin(tilt)) * stretchX;
    const tiltedY = (x * Math.sin(tilt) + y * Math.cos(tilt)) * stretchY;
    const scale = count === 1 ? maxScale : 0.48 + depth * 0.56;
    card.style.width = `${cardWidth}px`;
    card.style.transform = `translate3d(calc(-50% + ${tiltedX.toFixed(2)}px), calc(-50% + ${tiltedY.toFixed(2)}px), 0) scale(${scale.toFixed(3)})`;
    card.style.zIndex = String(Math.round(depth * 100));
    card.style.opacity = String(0.88 + depth * 0.12);
    if (depth > bestDepth) { bestDepth = depth; nearest = index; }
   });
   setFront(current => current === nearest ? current : nearest);
   if (visible && pageVisible) frame = requestAnimationFrame(draw);
  };
  frame = requestAnimationFrame(draw);
  return () => { cancelAnimationFrame(frame); resize.disconnect(); };
 }, [running, restrained, visible, pageVisible, count, items.length]);

 const rotate = (direction: number) => { phase.current -= direction * Math.PI * 2 / count; };
 const open = (index: number, button: HTMLButtonElement) => {
  if (suppressClick.current) { suppressClick.current = false; return; }
  opener.current = button; setModal(index % items.length);
 };
 if (!items.length) return null;
 const selected = modal === null ? null : items[modal];

 return (
  <section ref={section} aria-label={title} className="scroll-mt-24 overflow-hidden bg-white py-3 text-[#29251f]">
   <h3 className="text-center font-serif text-2xl font-light">{title}</h3>
   <div ref={stage} role="region" aria-label={`${title} images and films from HUME`} data-orbit={groupId} tabIndex={0}
    onFocusCapture={() => setFocused(true)} onBlurCapture={event => { if (!event.currentTarget.contains(event.relatedTarget as Node | null)) setFocused(false); }}
    onKeyDown={event => { if (restrained || event.target !== event.currentTarget) return; if (["ArrowLeft", "ArrowRight"].includes(event.key)) { event.preventDefault(); rotate(event.key === "ArrowRight" ? 1 : -1); } }}
    onPointerDown={event => { if (restrained) return; drag.current = { x: event.clientX, phase: phase.current, moved: false }; suppressClick.current = false; }}
    onPointerMove={event => { const start = drag.current; if (!start) return; const delta = event.clientX - start.x; if (Math.abs(delta) > 8) { start.moved = true; suppressClick.current = true; phase.current = start.phase + delta * 0.007; } }}
    onPointerUp={() => { drag.current = null; }} onPointerCancel={() => { drag.current = null; }} onPointerLeave={() => { drag.current = null; }}
    className={restrained ? "mx-auto mt-8 flex max-w-6xl gap-4 overflow-x-auto px-5 pb-5 scrollbar-none" : "relative isolate mt-4 h-[300px] w-full overflow-hidden touch-pan-y sm:mt-6 sm:h-[340px] lg:h-[360px]"}>
    {Array.from({length: restrained ? items.length : count}, (_,index) => {
     const item = items[index % items.length]; const image = item.kind === "image" ? item.url : item.poster;
     return <button key={`${item.id}-${index}`} ref={node => { cards.current[index] = node; }} type="button" tabIndex={index >= items.length ? -1 : 0} aria-hidden={index >= items.length ? true : undefined}
      aria-label={`Open ${item.title}${item.kind === "video" ? ", video" : ""}`} onClick={event => open(index, event.currentTarget)}
      className={`group overflow-hidden rounded-md bg-[#ddd9d1] outline-offset-4 focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#8c7758] ${restrained ? "relative w-[28vw] max-w-[150px] shrink-0 aspect-[3/4]" : "absolute left-1/2 top-1/2 aspect-[3/4] w-[84px] cursor-grab active:cursor-grabbing sm:w-[145px] lg:w-[165px]"}`}
      style={{borderRadius:6,clipPath:"inset(0 round 6px)",...(restrained ? {} : {transform:"translate3d(-50%,-50%,0)",willChange:visible?"transform":"auto"})}}>
      {item.kind === "video" && index === front && visible && !restrained ? <PreviewFilm item={item} running={running}/> : image ?
      // eslint-disable-next-line @next/next/no-img-element
      <img src={motionImage(image,480)} alt={item.title} loading="lazy" decoding="async" draggable={false} className="h-full w-full select-none object-cover"/> : <span className="flex h-full items-center justify-center"><Play size={24} strokeWidth={1}/></span>}
      {item.kind === "video" && <span className="absolute bottom-1 right-1 flex h-5 w-5 items-center justify-center rounded-full bg-black/25 text-white opacity-70 backdrop-blur-sm transition-opacity group-hover:opacity-100"><Play size={11} fill="currentColor"/></span>}
     </button>;
    })}
   </div>
   <div className="mx-auto mt-1 flex w-fit items-center gap-2 text-[#786c59]">
    {!restrained && <><button type="button" aria-label="Previous moment" onClick={() => rotate(-1)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5"><ArrowLeft size={17} strokeWidth={1.2}/></button><button type="button" aria-label={paused ? "Resume gallery animation" : "Pause gallery animation"} aria-pressed={paused} onClick={() => setPaused(value => !value)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5">{paused ? <Play size={14} strokeWidth={1.2}/> : <Pause size={14} strokeWidth={1.2}/>}</button><button type="button" aria-label="Next moment" onClick={() => rotate(1)} className="flex h-11 w-11 items-center justify-center rounded-full hover:bg-black/5"><ArrowRight size={17} strokeWidth={1.2}/></button></>}
   </div>
   <Dialog.Root open={modal !== null} onOpenChange={value => { if (!value) setModal(null); }}>
    <Dialog.Portal><Dialog.Overlay className="fixed inset-0 z-[210] bg-black/90 backdrop-blur-md"/>
     <Dialog.Content aria-describedby={undefined} onCloseAutoFocus={event => { event.preventDefault(); opener.current?.focus(); }} className="fixed inset-0 z-[211] flex flex-col items-center justify-center gap-4 p-4 text-white outline-none sm:p-8">
      <Dialog.Title className="sr-only">{selected?.title || "HUME media viewer"}</Dialog.Title>
      <Dialog.Close aria-label="Close media viewer" className="absolute right-3 top-3 z-10 flex h-12 w-12 items-center justify-center rounded-full bg-black/50"><X/></Dialog.Close>
      {selected && <><div className="flex min-h-0 w-full max-w-5xl flex-1 items-center justify-center overflow-hidden">{selected.kind === "video" ? <video key={selected.id} src={motionVideo(selected.url,960)} poster={selected.poster} controls playsInline autoPlay={!restrained} preload="metadata" className="max-h-full max-w-full"/> :
      // eslint-disable-next-line @next/next/no-img-element
      <img src={motionImage(selected.url,1600)} alt={selected.title} className="max-h-full max-w-full object-contain"/>}</div><div className="flex gap-4"><button type="button" aria-label="Previous media" className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30" onClick={() => setModal((modal! + items.length - 1) % items.length)}><ArrowLeft size={19}/></button><button type="button" aria-label="Next media" className="flex h-12 w-12 items-center justify-center rounded-full border border-white/30" onClick={() => setModal((modal! + 1) % items.length)}><ArrowRight size={19}/></button></div></>}
     </Dialog.Content>
    </Dialog.Portal>
   </Dialog.Root>
  </section>
 );
}

export default function HomeVideoCarouselSection(){
 const [items,setItems]=useState<MotionMedia[]>([]);
 useEffect(()=>{const controller=new AbortController();fetch('/api/motion',{signal:controller.signal,cache:'no-store'}).then(async r=>{if(r.ok){const data=await r.json();if(Array.isArray(data.items))setItems(data.items);}}).catch(()=>undefined);return()=>controller.abort();},[]);
 if(!items.length)return null;
 const groups=groupMotionItems(items).filter(g=>g.items.length);
 return <section id="hume-in-motion" aria-labelledby="hume-motion-title" className="scroll-mt-24 bg-white py-9 md:py-14"><h2 id="hume-motion-title" className="text-center font-serif text-[clamp(38px,5vw,56px)] font-light tracking-[-0.035em]">HUME <em className="font-light text-[#8c7758]">live feed</em></h2><div className="mx-auto mt-5 grid max-w-[1600px] grid-cols-1 gap-3 md:grid-cols-3">{groups.map(g=><MotionOrbit key={g.id} items={g.items} title={g.label} groupId={g.id}/>)}</div></section>;
}
