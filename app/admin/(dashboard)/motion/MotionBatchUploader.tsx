"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Upload, X } from "lucide-react";
import { runMotionUploadQueue, validateMotionFile, type MotionUploadEntry } from "@/lib/motion-upload-queue";
import type { MotionMedia } from "@/lib/motion-media";

type Item = MotionMedia & { providerFileId: string };

async function request(url: string, signal: AbortSignal, init?: RequestInit) {
  const response = await fetch(url, { ...init, signal, cache: "no-store" });
  const data = await response.json();
  if (!response.ok) throw new Error(data.error || "Request failed. Please retry.");
  return data;
}

function uploadFile(file: File, auth: Record<string, string>, progress: (value: number) => void, signal: AbortSignal): Promise<string> {
  return new Promise((resolve, reject) => {
    const body = new FormData();
    body.append("file", file); body.append("fileName", file.name.replace(/[^a-zA-Z0-9._-]/g, "_"));
    body.append("folder", "/hume-motion"); body.append("useUniqueFileName", "true");
    Object.entries(auth).forEach(([key, value]) => body.append(key, String(value)));
    const xhr = new XMLHttpRequest();
    const abort = () => xhr.abort();
    xhr.open("POST", "https://upload.imagekit.io/api/v1/files/upload"); xhr.timeout = 300000;
    xhr.upload.onprogress = event => { if (event.lengthComputable) progress(Math.round(event.loaded / event.total * 100)); };
    xhr.onerror = () => reject(new Error("Upload interrupted. Check your connection and retry."));
    xhr.ontimeout = () => reject(new Error("Upload timed out. Please retry."));
    xhr.onabort = () => reject(new Error("Upload cancelled."));
    xhr.onloadend = () => signal.removeEventListener("abort", abort);
    xhr.onload = () => {
      try {
        const data = JSON.parse(xhr.responseText);
        if (xhr.status < 200 || xhr.status >= 300 || !data.fileId) throw new Error(data.message || "ImageKit upload failed.");
        resolve(data.fileId);
      } catch (error) { reject(error); }
    };
    if (signal.aborted) { reject(new Error("Upload cancelled.")); return; }
    signal.addEventListener("abort", abort, { once: true }); xhr.send(body);
  });
}

function FilePreview({ file }: { file: File }) {
  const preview = useRef<HTMLImageElement | HTMLVideoElement | null>(null);
  useEffect(() => {
    const url = URL.createObjectURL(file);
    const element = preview.current;
    if (element) element.src = url;
    return () => {
      element?.removeAttribute("src");
      if (element instanceof HTMLVideoElement) element.load();
      URL.revokeObjectURL(url);
    };
  }, [file]);
  return file.type.startsWith("video/") ? <video ref={node => { preview.current = node; }} muted playsInline preload="metadata" className="h-full w-full object-cover"/> :
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={node => { preview.current = node; }} alt={file.name} className="h-full w-full object-cover"/>;
}

export default function MotionBatchUploader({ configured, busy, nextPosition, onBusyChange, onSaved }: {
  configured: boolean | null; busy: boolean; nextPosition: number; onBusyChange: (value: boolean) => void; onSaved: (item: Item) => void;
}) {
  const [entries, setEntries] = useState<MotionUploadEntry[]>([]);
  const [galleryGroup,setGalleryGroup] = useState("production");
  const [featured, setFeatured] = useState(false);
  const [error, setError] = useState(""); const [notice, setNotice] = useState("");
  const controller = useRef<AbortController | null>(null);
  const submitting = useRef(false);
  useEffect(() => () => controller.current?.abort(), []);
  const pending = entries.filter(item => item.status !== "saved");
  const update = (id: string, changes: Partial<MotionUploadEntry>) => setEntries(current => current.map(item => item.id === id ? { ...item, ...changes } : item));

  const select = (files: FileList | null) => {
    if (!files) return;
    const accepted: MotionUploadEntry[] = []; const rejected: string[] = [];
    for (const file of Array.from(files)) {
      const reason = validateMotionFile(file);
      if (reason) { rejected.push(`${file.name}: ${reason}`); continue; }
      accepted.push({ id: crypto.randomUUID(), file, title: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ").slice(0, 180).trim() || "HUME moment", caption: "", featured, status: "queued", progress: 0 });
    }
    setEntries(current => [...current, ...accepted]); setNotice(""); setError(rejected.slice(0, 2).join(" ") + (rejected.length > 2 ? ` ${rejected.length - 2} more files skipped.` : ""));
  };

  const upload = async () => {
    if (busy || submitting.current || !pending.length || pending.some(item => !item.title.trim())) return;
    submitting.current = true; onBusyChange(true); setError(""); setNotice("");
    const abort = new AbortController(); controller.current = abort;
    try {
      const result = await runMotionUploadQueue<Item>(entries, {
        startPosition: nextPosition, signal: abort.signal,
        upload: async (file, progress) => uploadFile(file, await request("/api/admin/motion/auth", abort.signal, { method: "POST" }), progress, abort.signal),
        save: async (entry, fileId, position) => (await request("/api/admin/motion", abort.signal, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId, title: entry.title, caption: entry.caption, featured: entry.featured, galleryGroup, position }) })).item,
        update: (id, changes) => { if (!abort.signal.aborted) update(id, changes); },
        saved: item => { if (!abort.signal.aborted) onSaved(item); },
      });
      if (!abort.signal.aborted) {
        setNotice(`${result.succeeded} file${result.succeeded === 1 ? "" : "s"} saved${result.failed ? `; ${result.failed} failed. Retry the failed files below.` : "."}`);
      }
    } finally {
      submitting.current = false;
      if (!abort.signal.aborted) onBusyChange(false);
    }
  };

  const completed = entries.filter(item => item.status === "saved").length;
  return <section className="space-y-3 rounded-xl border border-white/10 bg-white/[.03] p-3 sm:p-4"><label className="flex items-center gap-2 text-xs">Upload to oval<select aria-label="Upload to oval" value={galleryGroup} disabled={busy} onChange={e=>setGalleryGroup(e.target.value)} className="min-h-11 rounded-lg bg-[#222] px-3"><option value="production">Production</option><option value="perfumes">Perfumes &amp; Aesthetics</option><option value="shipping">Shipping &amp; More</option></select></label>
    <div className="flex items-center justify-between gap-3"><h2 className="text-sm font-medium">Add photos & videos</h2>{entries.length > 0 && <span aria-live="polite" className="text-xs text-white/50">{completed ? `${completed}/${entries.length} saved` : `${entries.length} selected`}</span>}</div>
    {error && <p role="alert" className="rounded-lg bg-red-400/10 p-2 text-xs text-red-200">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-green-400/10 p-2 text-xs text-green-200">{notice}</p>}
    <div className="flex gap-2">
      <label className={`relative flex min-h-11 flex-1 items-center justify-center gap-2 overflow-hidden rounded-lg border border-dashed border-white/25 px-3 text-sm ${busy || !configured ? "opacity-40" : "cursor-pointer hover:bg-white/5"}`}>
        <Upload size={16}/>{entries.length ? "Add more" : "Choose photos / videos"}
        <input aria-label="Choose photos and videos" type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,video/quicktime" disabled={busy || !configured} onChange={event => { select(event.target.files); event.target.value = ""; }} className="absolute inset-0 h-full w-full cursor-pointer opacity-0"/>
      </label>
      <button type="button" disabled={busy || !configured || !pending.length} onClick={() => void upload()} className="min-h-11 shrink-0 rounded-lg bg-[#dcc79e] px-4 text-sm font-semibold text-black disabled:opacity-40">{busy ? "Uploading…" : pending.some(item => item.status === "error") ? `Retry ${pending.length}` : `Upload${pending.length ? ` ${pending.length}` : ""}`}</button>
    </div>
    <label className="flex min-h-11 items-center gap-2 text-xs"><input type="checkbox" disabled={busy} checked={featured} onChange={event => { const checked = event.target.checked; setFeatured(checked); setEntries(current => current.map(item => item.status === "saved" ? item : { ...item, featured: checked })); }}/>Show this batch in live feed</label>
    {entries.length > 0 && <div role="region" aria-label="Selected upload previews" tabIndex={0} className="grid max-h-64 grid-cols-3 gap-2 overflow-y-auto overscroll-contain rounded-lg sm:grid-cols-5 lg:grid-cols-6">{entries.map(entry => <article key={entry.id} className="relative min-w-0 overflow-hidden rounded-lg border border-white/10 bg-black/20">
      <div className="aspect-square overflow-hidden"><FilePreview file={entry.file}/></div>
      <button type="button" disabled={busy} aria-label={`Remove ${entry.file.name} from upload list`} onClick={() => setEntries(current => current.filter(item => item.id !== entry.id))} className="absolute right-0 top-0 flex h-11 w-11 items-center justify-center text-white disabled:opacity-30"><span className="rounded-full bg-black/65 p-1"><X size={13}/></span></button>
      <div className={`flex min-h-7 items-center gap-1 px-1.5 py-1 text-[10px] ${entry.status === "error" ? "text-red-200" : entry.status === "saved" ? "text-green-200" : "text-white/60"}`}>{entry.status === "saved" ? <><Check size={11}/>Saved</> : entry.status === "uploading" ? `${entry.progress}%` : entry.status === "saving" ? "Saving…" : entry.status === "error" ? <span title={entry.error}>Failed</span> : "Ready"}</div>
      {(entry.status === "uploading" || entry.status === "saving") && <progress aria-label={`Upload progress for ${entry.file.name}`} value={entry.progress} max={100} className="absolute bottom-0 h-1 w-full"/>}
    </article>)}</div>}
    {entries.some(item => item.status === "error") && <p role="alert" className="text-xs text-red-200">{entries.find(item => item.status === "error")?.error}</p>}
    {entries.length > 0 && !busy && <div className="flex justify-between text-xs text-white/50"><button type="button" onClick={() => setEntries([])} className="min-h-11 px-2">Clear selection</button>{completed > 0 && <button type="button" onClick={() => setEntries(current => current.filter(item => item.status !== "saved"))} className="min-h-11 px-2">Clear saved</button>}</div>}
  </section>;
}
