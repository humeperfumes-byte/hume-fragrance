"use client";
import { useEffect, useState } from "react";
import { ArrowDown, ArrowUp, Film, ImageIcon } from "lucide-react";
import { motionImage, type MotionMedia } from "@/lib/motion-media";
import MotionBatchUploader from "./MotionBatchUploader";

type Item = MotionMedia & {providerFileId:string};
const inputClass="w-full rounded-lg border border-white/15 bg-black/20 p-3 text-sm text-white outline-none focus:border-[#c8b38a]";
async function jsonRequest(url:string, init?:RequestInit) {
 const response=await fetch(url,{...init,cache:"no-store"}); const data=await response.json();
 if(!response.ok)throw new Error(data.error || "Request failed");return data;
}
export default function MotionManager(){
 const [items,setItems]=useState<Item[]>([]);const [configured,setConfigured]=useState<boolean|null>(null);
 const [loading,setLoading]=useState(true);const [error,setError]=useState("");const [notice,setNotice]=useState("");
 const [busy,setBusy]=useState(false);
 useEffect(()=>{Promise.all([jsonRequest("/api/admin/motion"),jsonRequest("/api/admin/motion/auth")]).then(([gallery,status])=>{setItems(gallery.items);setConfigured(status.configured);}).catch(err=>setError(err.message)).finally(()=>setLoading(false));},[]);
 const save=async(item:Item)=>{
  setBusy(true);setError("");setNotice("");
  try{const data=await jsonRequest("/api/admin/motion",{method:"PATCH",headers:{"Content-Type":"application/json"},body:JSON.stringify(item)});setItems(current=>current.map(i=>i.id===item.id?data.item:i).sort((a,b)=>a.position-b.position));setNotice("Gallery updated.");}catch(err){setError(err instanceof Error?err.message:"Save failed");}finally{setBusy(false);}
 };
 const edit=(id:string,values:Partial<Item>)=>setItems(current=>current.map(i=>i.id===id?{...i,...values}:i));
 const move=async(index:number,delta:number)=>{
  const reordered=[...items];const target=index+delta;if(target<0 || target>=items.length)return;
  [reordered[index],reordered[target]]=[reordered[target],reordered[index]];setBusy(true);setError("");
  try{const result=await jsonRequest("/api/admin/motion/reorder",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({ids:reordered.map(i=>i.id)})});setItems(result.items);setNotice("Order saved.");}catch(err){setError(err instanceof Error?err.message:"Could not reorder");}finally{setBusy(false);}
 };
 return <div className="mx-auto max-w-6xl space-y-6 p-4 text-white sm:p-6">
  <header><p className="text-xs uppercase tracking-[0.2em] text-[#c8b38a]">Homepage gallery · ImageKit</p><h1 className="mt-2 text-2xl font-semibold">HUME in Motion</h1><p className="mt-2 max-w-2xl text-sm leading-relaxed text-white/60">Upload your images and films, choose what appears, and arrange the story. Other website uploads continue to use Cloudinary.</p><a href="/#hume-in-motion" target="_blank" rel="noreferrer" className="mt-3 inline-block text-sm text-[#dac69e] underline">Preview homepage gallery</a></header>
  {error && <div role="alert" className="rounded-xl border border-red-400/30 bg-red-400/10 p-4 text-sm text-red-200">{error}</div>}
  {notice && <p role="status" className="rounded-xl bg-green-400/10 p-4 text-sm text-green-200">{notice}</p>}
  {configured===false && <div className="rounded-xl border border-amber-300/25 bg-amber-300/10 p-4 text-sm leading-relaxed text-amber-100">ImageKit setup is needed. Add IMAGEKIT_PUBLIC_KEY and IMAGEKIT_PRIVATE_KEY to the server environment, then restart the server. Your private key stays on the server.</div>}
  <MotionBatchUploader configured={configured} busy={busy} onBusyChange={setBusy} nextPosition={Math.min(10000,Math.max(-1,...items.map(item=>item.position))+1)} onSaved={item=>setItems(current=>(current.some(existing=>existing.id===item.id)?current.map(existing=>existing.id===item.id?item:existing):[...current,item]).sort((a,b)=>a.position-b.position))}/>
  <section><h2 className="text-lg font-medium">Your moments <span className="text-sm text-white/40">({items.length})</span></h2><p className="mt-1 text-xs text-white/50">Enable visibility, then save changes. Uncheck to hide without deleting the original.</p>
   {loading?<p className="py-8 text-white/50">Loading gallery…</p>:!items.length?<div className="mt-4 rounded-2xl border border-white/10 p-8 text-center text-sm text-white/50">Your library is empty. Upload an image or video and enable Show in HUME in Motion to display it in the live feed.</div>:<div className="mt-4 grid items-start gap-3 sm:grid-cols-2 xl:grid-cols-3">{items.map((item,index)=><article key={item.id} className="min-w-0 rounded-xl border border-white/10 bg-white/[.03] p-3">
    <div className="flex items-start gap-3">
     <a href={item.url} target="_blank" rel="noreferrer" aria-label={`Preview ${item.title}`} className="block h-24 w-20 shrink-0 overflow-hidden rounded-lg bg-black/20">
      {item.kind==="video"?<video src={item.url} poster={item.poster} muted playsInline preload="none" className="h-full w-full object-cover"/>:
      // eslint-disable-next-line @next/next/no-img-element
      <img src={motionImage(item.url,160)} alt={item.title} loading="lazy" className="h-full w-full object-cover"/>}
     </a>
     <div className="min-w-0 flex-1"><span className="flex items-center gap-1.5 text-[10px] text-white/45">{item.kind==="video"?<Film size={12}/>:<ImageIcon size={12}/>}ImageKit · {index+1}</span><h3 className="mt-1.5 break-words text-sm font-medium leading-snug">{item.title}</h3><span className={`mt-2 inline-block rounded-full px-2 py-0.5 text-[10px] ${item.featured?"bg-green-400/10 text-green-200":"bg-white/5 text-white/45"}`}>{item.featured?"Shown in feed":"Hidden"}</span></div>
     <div className="flex shrink-0 flex-col"><button aria-label={`Move ${item.title} up`} disabled={busy || index===0} onClick={()=>void move(index,-1)} className="flex h-11 w-9 items-center justify-center rounded-lg hover:bg-white/5 disabled:opacity-25"><ArrowUp size={14}/></button><button aria-label={`Move ${item.title} down`} disabled={busy || index===items.length-1} onClick={()=>void move(index,1)} className="flex h-11 w-9 items-center justify-center rounded-lg hover:bg-white/5 disabled:opacity-25"><ArrowDown size={14}/></button></div>
    </div>
    <details className="mt-3 border-t border-white/10 pt-2"><summary className="cursor-pointer py-2 text-xs text-[#dac69e]">Edit title, caption{item.kind==="video"?" & cover":""}</summary><div className="space-y-3 pt-2"><label className="block text-xs">Title<input disabled={busy} maxLength={180} className={inputClass+" mt-1"} value={item.title} onChange={e=>edit(item.id,{title:e.target.value})}/></label><label className="block text-xs">Caption<textarea rows={2} disabled={busy} maxLength={1000} className={inputClass+" mt-1"} value={item.caption} onChange={e=>edit(item.id,{caption:e.target.value})}/></label>{item.kind==="video" && <><video src={item.url} poster={item.poster} controls playsInline preload="none" className="max-h-40 w-full rounded-lg bg-black/20"/><label className="block text-xs">Video cover image URL (ImageKit)<input disabled={busy} type="url" className={inputClass+" mt-1"} value={item.poster} onChange={e=>edit(item.id,{poster:e.target.value})}/></label></>}</div></details>
    <label className="flex min-h-11 items-center gap-2 text-xs"><input disabled={busy} type="checkbox" checked={item.featured} onChange={e=>edit(item.id,{featured:e.target.checked})}/>Show in live feed</label>
    <div className="flex flex-wrap items-center gap-2"><button disabled={busy || !item.title.trim()} onClick={()=>void save(item)} className="min-h-11 rounded-lg bg-white/10 px-3 text-xs disabled:opacity-40">Save changes</button><button className="min-h-11 px-2 text-xs text-[#dac69e]" onClick={()=>void navigator.clipboard.writeText(item.url).then(()=>setNotice("Media URL copied.")).catch(()=>setError("Clipboard access unavailable."))}>Copy URL</button></div>
   </article>)}</div>}

  </section>
 </div>;
}
