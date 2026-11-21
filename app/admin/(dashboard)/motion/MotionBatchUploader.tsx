"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Upload, X } from "lucide-react";
import { runMotionUploadQueue, validateMotionFile, type MotionUploadEntry } from "@/lib/motion-upload-queue";
import type { MotionMedia } from "@/lib/motion-media";

type Item = MotionMedia & { providerFileId: string };
const field = "w-full min-w-0 rounded-lg border border-white/15 bg-black/20 p-2 text-sm text-white disabled:opacity-60";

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
  return file.type.startsWith("video/") ? <video ref={node => { preview.current = node; }} muted playsInline preload="metadata" className="h-24 w-20 rounded-lg object-cover"/> :
    // eslint-disable-next-line @next/next/no-img-element
    <img ref={node => { preview.current = node; }} alt={file.name} className="h-24 w-20 rounded-lg object-cover"/>;
}

export default function MotionBatchUploader({ configured, busy, nextPosition, onBusyChange, onSaved }: {
  configured: boolean | null; busy: boolean; nextPosition: number; onBusyChange: (value: boolean) => void; onSaved: (item: Item) => void;
}) {
  const [entries, setEntries] = useState<MotionUploadEntry[]>([]);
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
      accepted.push({ id: crypto.randomUUID(), file, title: file.name.replace(/\.[^.]+$/, "").replace(/[-_]/g, " ").slice(0, 180), caption: "", featured, status: "queued", progress: 0 });
    }
    setEntries(current => [...current, ...accepted]); setNotice(""); setError(rejected.join(" "));
  };

  const upload = async () => {
    if (busy || submitting.current || !pending.length || pending.some(item => !item.title.trim())) return;
    submitting.current = true; onBusyChange(true); setError(""); setNotice("");
    const abort = new AbortController(); controller.current = abort;
    try {
      const result = await runMotionUploadQueue<Item>(entries, {
        startPosition: nextPosition, signal: abort.signal,
        upload: async (file, progress) => uploadFile(file, await request("/api/admin/motion/auth", abort.signal, { method: "POST" }), progress, abort.signal),
        save: async (entry, fileId, position) => (await request("/api/admin/motion", abort.signal, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ fileId, title: entry.title, caption: entry.caption, featured: entry.featured, position }) })).item,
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

  return <section className="space-y-4 rounded-2xl border border-white/10 bg-white/[.03] p-4 sm:p-6">
    <h2 className="text-lg font-medium">Upload images and videos</h2>
    {error && <p role="alert" className="rounded-lg bg-red-400/10 p-3 text-sm text-red-200">{error}</p>}
    {notice && <p role="status" className="rounded-lg bg-green-400/10 p-3 text-sm text-green-200">{notice}</p>}
    <label className="flex min-h-36 cursor-pointer flex-col items-center justify-center gap-3 rounded-xl border border-dashed border-white/25 p-5 text-center">
      <Upload className="text-[#c8b38a]"/><span className="text-sm">Choose multiple images or videos</span>
      <span className="text-xs text-white/50">Select several files together · Images up to 25 MB each · Videos up to 100 MB each</span>
      <input type="file" multiple accept="image/jpeg,image/png,image/webp,image/avif,image/gif,video/mp4,video/webm,video/quicktime" disabled={busy || !configured} onChange={event => { select(event.target.files); event.target.value = ""; }} className="max-w-full text-xs"/>
    </label>
    <label className="flex min-h-11 items-center gap-3 text-sm"><input type="checkbox" disabled={busy} checked={featured} onChange={event => { setFeatured(event.target.checked); setEntries(current => current.map(item => item.status === "saved" ? item : { ...item, featured: event.target.checked })); }}/>Show selected uploads in HUME live feed</label>
    {entries.length > 0 && <div className="space-y-3">{entries.map(entry => <article key={entry.id} className="flex min-w-0 gap-3 rounded-xl border border-white/10 p-3">
      <div className="shrink-0"><FilePreview file={entry.file}/></div>
      <div className="min-w-0 flex-1 space-y-2">
        <div className="flex items-start justify-between gap-2"><p className="break-all text-xs text-white/50">{entry.file.name}</p><button type="button" disabled={busy} aria-label={`Remove ${entry.file.name} from upload list`} onClick={() => setEntries(current => current.filter(item => item.id !== entry.id))} className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg hover:bg-white/10 disabled:opacity-30"><X size={15}/></button></div>
        <label className="block text-xs">Title<input maxLength={180} className={field + " mt-1"} disabled={busy || entry.status === "saved"} value={entry.title} onChange={event => update(entry.id, { title: event.target.value })}/></label>
        <label className="block text-xs">Caption (optional)<input maxLength={1000} className={field + " mt-1"} disabled={busy || entry.status === "saved"} value={entry.caption} onChange={event => update(entry.id, { caption: event.target.value })}/></label>
        <label className="flex min-h-9 items-center gap-2 text-xs"><input type="checkbox" disabled={busy || entry.status === "saved"} checked={entry.featured} onChange={event => update(entry.id, { featured: event.target.checked })}/>Show in live feed</label>
        <p role="status" className={`flex items-center gap-1 text-xs ${entry.status === "error" ? "text-red-200" : entry.status === "saved" ? "text-green-200" : "text-white/50"}`}>{entry.status === "saved" ? <><Check size={13}/>Saved</> : entry.status === "uploading" ? `Uploading ${entry.progress}%` : entry.status === "saving" ? "Saving to gallery…" : entry.status === "error" ? entry.error : "Ready to upload"}</p>
        {(entry.status === "uploading" || entry.status === "saving") && <progress aria-label={`Upload progress for ${entry.file.name}`} value={entry.progress} max={100} className="block w-full"/>}
      </div>
    </article>)}</div>}
    <div className="flex flex-wrap items-center gap-3"><button type="button" disabled={busy || !configured || !pending.length || pending.some(item => !item.title.trim())} onClick={() => void upload()} className="min-h-11 rounded-lg bg-[#dcc79e] px-5 text-sm font-semibold text-black disabled:opacity-40">{busy ? "Uploading / saving…" : pending.some(item => item.status === "error") ? `Retry ${pending.length} pending file${pending.length === 1 ? "" : "s"}` : `Upload ${pending.length || "selected"} file${pending.length === 1 ? "" : "s"} to ImageKit`}</button>{entries.some(item => item.status === "saved") && <button type="button" disabled={busy} onClick={() => setEntries(current => current.filter(item => item.status !== "saved"))} className="min-h-11 px-3 text-xs text-white/60">Clear completed</button>}</div>
  </section>;
}
