"use client";

import { useEffect, useState } from "react";
import { ArrowLeft, ArrowRight, Eye, EyeOff, Play } from "lucide-react";
import { motionImage, motionGroups, type MotionGroup, type MotionMedia } from "@/lib/motion-media";
import MotionBatchUploader from "./MotionBatchUploader";

type Item = MotionMedia & { providerFileId: string };
const PAGE_SIZE = 12;
async function request(url: string, init?: RequestInit) {
 const response = await fetch(url, { ...init, cache: "no-store" });
 const data = await response.json();
 if (!response.ok) throw new Error(data.error || "Please retry.");
 return data;
}

export default function MotionManager() {
 const [items, setItems] = useState<Item[]>([]);
 const [configured, setConfigured] = useState<boolean | null>(null);
 const [loading, setLoading] = useState(true);
 const [busy, setBusy] = useState(false);
 const [error, setError] = useState("");
 const [notice, setNotice] = useState("");
 const [selected, setSelected] = useState<string[]>([]);
 const [page, setPage] = useState(0);
 useEffect(() => {
  Promise.all([request("/api/admin/motion"), request("/api/admin/motion/auth")]).then(([gallery, status]) => { setItems(gallery.items); setConfigured(status.configured); }).catch(err => setError(err.message)).finally(() => setLoading(false));
 }, []);
 const pages = Math.max(1, Math.ceil(items.length / PAGE_SIZE));
 const currentPage = Math.min(page, pages - 1);
 const visible = items.slice(currentPage * PAGE_SIZE, (currentPage + 1) * PAGE_SIZE);
 const updateVisibility = async (ids: string[], featured: boolean) => {
  if (busy || !ids.length) return;
  setBusy(true); setError(""); setNotice("");
  try {
   const data = await request("/api/admin/motion/visibility", { method: "PATCH", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids, featured }) });
   const updated = new Set<string>(data.ids);
   setItems(current => current.map(item => updated.has(item.id) ? { ...item, featured: data.featured } : item));
   setNotice(`${updated.size} ${updated.size === 1 ? "item" : "items"} ${featured ? "shown in" : "hidden from"} the feed.`); setSelected([]);
  } catch (err) { setError(err instanceof Error ? err.message : "Please retry."); }
  finally { setBusy(false); }
 };
 const move = async (delta: number) => {
  if (busy || selected.length !== 1) return;
  const index = items.findIndex(item => item.id === selected[0]); const target = index + delta;
  if (index < 0 || target < 0 || target >= items.length) return;
  const reordered = [...items]; [reordered[index], reordered[target]] = [reordered[target], reordered[index]];
  setBusy(true); setError("");
  try { const data = await request("/api/admin/motion/reorder", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ ids: reordered.map(item => item.id) }) }); setItems(data.items); setPage(Math.floor(target / PAGE_SIZE)); }
  catch (err) { setError(err instanceof Error ? err.message : "Could not reorder."); }
  finally { setBusy(false); }
 };
 const assignGroup = async (galleryGroup: MotionGroup) => {
 if (busy || !selected.length) return;setBusy(true);setError("");
 try{const data=await request('/api/admin/motion/group',{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({ids:selected,galleryGroup})});const changed=new Map<string,Item>(data.items.map((item:Item)=>[item.id,item]));setItems(current=>current.map(item=>changed.get(item.id)||item));setSelected([]);setNotice('Oval updated.');}catch(err){setError(err instanceof Error?err.message:'Could not move media.');}finally{setBusy(false);}
 };
 const selectedIndex = selected.length === 1 ? items.findIndex(item => item.id === selected[0]) : -1;
 return <div className="mx-auto max-w-6xl space-y-4 px-0 py-1 text-white sm:p-3">
  <header className="flex items-center justify-between gap-3"><h1 className="text-xl font-semibold">HUME live feed</h1><a href="/#hume-in-motion" target="_blank" rel="noreferrer" className="flex min-h-11 items-center text-xs text-[#dac69e] underline">Preview feed</a></header>
  {error && <p role="alert" className="rounded-lg bg-red-400/10 p-3 text-xs text-red-200">{error}</p>}
  {notice && <p role="status" className="rounded-lg bg-green-400/10 p-3 text-xs text-green-200">{notice}</p>}
  {configured === false && <p className="rounded-lg bg-amber-300/10 p-3 text-xs text-amber-100">Add IMAGEKIT_PUBLIC_KEY and IMAGEKIT_PRIVATE_KEY to enable uploads.</p>}
  <MotionBatchUploader configured={configured} busy={busy} onBusyChange={setBusy} nextPosition={Math.min(10000, Math.max(-1, ...items.map(item => item.position)) + 1)} onSaved={item => setItems(current => (current.some(entry => entry.id === item.id) ? current.map(entry => entry.id === item.id ? item : entry) : [...current, item]).sort((a,b) => a.position - b.position))}/>
  <section className="space-y-3" aria-label="Saved media"><div className="flex flex-wrap gap-3 text-xs text-white/60">{motionGroups.map(g=><span key={g.id}>{g.label} · {items.filter(i=>(i.galleryGroup||"production")===g.id&&i.featured).length}/20 live</span>)}</div>
   <div className="flex items-center justify-between gap-2"><h2 className="text-sm font-medium">Media <span className="text-white/40">({items.length})</span></h2>{items.length > 0 && <label className="flex min-h-11 items-center gap-2 text-xs text-white/60"><input type="checkbox" disabled={busy} checked={selected.length === items.length} onChange={event => setSelected(event.target.checked ? items.map(item => item.id) : [])}/>Select all</label>}</div>
   {selected.length > 0 && <div className="sticky top-0 z-10 flex flex-wrap items-center gap-1 rounded-lg border border-white/10 bg-[#1b1b1e] p-1.5"><span className="px-2 text-xs text-white/50">{selected.length} selected</span><select aria-label="Move selected media to oval" disabled={busy} value="" onChange={e=>void assignGroup(e.target.value as MotionGroup)} className="min-h-11 rounded-lg bg-[#222] px-2 text-xs"><option value="" disabled>Move to oval…</option>{motionGroups.map(g=><option key={g.id} value={g.id}>{g.label}</option>)}</select><button type="button" disabled={busy} onClick={() => void updateVisibility(selected,true)} className="min-h-11 rounded-lg px-3 text-xs text-green-200 hover:bg-white/5">Show</button><button type="button" disabled={busy} onClick={() => void updateVisibility(selected,false)} className="min-h-11 rounded-lg px-3 text-xs text-white/70 hover:bg-white/5">Hide</button>{selected.length === 1 && <><button type="button" aria-label="Move selected media earlier" disabled={busy || selectedIndex <= 0} onClick={() => void move(-1)} className="flex h-11 w-11 items-center justify-center disabled:opacity-25"><ArrowLeft size={16}/></button><button type="button" aria-label="Move selected media later" disabled={busy || selectedIndex === items.length - 1} onClick={() => void move(1)} className="flex h-11 w-11 items-center justify-center disabled:opacity-25"><ArrowRight size={16}/></button></>}</div>}
   {loading ? <p className="py-6 text-xs text-white/50">Loading media…</p> : !items.length ? <p className="rounded-lg border border-dashed border-white/10 p-6 text-center text-xs text-white/40">Your uploaded photos and videos will appear here.</p> : <div className="grid grid-cols-3 gap-2 sm:grid-cols-4 lg:grid-cols-6">{visible.map((item,index) => <article key={item.id} className={`relative min-w-0 overflow-hidden rounded-lg border ${selected.includes(item.id) ? "border-[#dcc79e]" : "border-white/10"} bg-white/[.03]`}>
    <a href={item.url} target="_blank" rel="noreferrer" aria-label={`Preview ${item.title}`} className="block aspect-square overflow-hidden bg-black/20">{item.kind === "video" ? <video src={item.url} poster={item.poster} muted playsInline preload="none" className="h-full w-full object-cover"/> :
    // eslint-disable-next-line @next/next/no-img-element
    <img src={motionImage(item.url,240)} alt={item.title} loading="lazy" className="h-full w-full object-cover"/>}</a>
    <label className="absolute left-0 top-0 flex h-11 w-11 items-center justify-center rounded-br-lg bg-black/30"><input type="checkbox" aria-label={`Select ${item.title}, item ${currentPage * PAGE_SIZE + index + 1}`} disabled={busy} checked={selected.includes(item.id)} onChange={event => setSelected(current => event.target.checked ? [...current,item.id] : current.filter(id => id !== item.id))}/></label>
    {item.kind === "video" && <Play size={12} className="pointer-events-none absolute right-2 top-2 text-white"/>}
    <button type="button" disabled={busy} aria-label={`${item.featured ? "Hide" : "Show"} ${item.title} in live feed`} onClick={() => void updateVisibility([item.id],!item.featured)} className={`flex min-h-11 w-full items-center justify-center gap-1 text-[10px] ${item.featured ? "text-green-200" : "text-white/45"}`}>{item.featured ? <Eye size={13}/> : <EyeOff size={13}/>} {item.featured ? "Live" : "Hidden"} · {motionGroups.find(g=>g.id===(item.galleryGroup||"production"))?.label}</button>
   </article>)}</div>}
   {pages > 1 && <div className="flex items-center justify-center gap-4"><button type="button" aria-label="Previous media page" disabled={currentPage === 0} onClick={() => setPage(currentPage - 1)} className="flex h-11 w-11 items-center justify-center disabled:opacity-25"><ArrowLeft size={16}/></button><span className="text-xs text-white/50">{currentPage + 1} / {pages}</span><button type="button" aria-label="Next media page" disabled={currentPage === pages - 1} onClick={() => setPage(currentPage + 1)} className="flex h-11 w-11 items-center justify-center disabled:opacity-25"><ArrowRight size={16}/></button></div>}
  </section>
 </div>;
}
