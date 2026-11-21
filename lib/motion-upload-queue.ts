export type MotionUploadEntry = {
  id: string;
  file: File;
  title: string;
  caption: string;
  featured: boolean;
  fileId?: string;
  position?: number;
  status: "queued" | "uploading" | "saving" | "saved" | "error";
  progress: number;
  error?: string;
};

export function validateMotionFile(file: Pick<File, "type" | "size">) {
  const allowed = ["image/jpeg", "image/png", "image/webp", "image/avif", "image/gif", "video/mp4", "video/webm", "video/quicktime"];
  if (!allowed.includes(file.type)) return "Choose a JPG, PNG, WebP, AVIF, GIF, MP4, WebM or MOV file.";
  const limit = file.type.startsWith("video/") ? 100 : 25;
  if (file.size > limit * 1024 * 1024) return `File exceeds the ${limit} MB limit.`;
  return null;
}

/** Each file can fail independently; a save retry reuses its existing ImageKit file. */
export async function runMotionUploadQueue<T>(entries: MotionUploadEntry[], options: {
  startPosition: number;
  upload: (file: File, progress: (value: number) => void) => Promise<string>;
  save: (entry: MotionUploadEntry, fileId: string, position: number) => Promise<T>;
  update: (id: string, changes: Partial<MotionUploadEntry>) => void;
  saved: (item: T) => void;
  signal?: AbortSignal;
}) {
  let succeeded = 0; let failed = 0;
  for (const [index, entry] of entries.filter(item => item.status !== "saved").entries()) {
    if (options.signal?.aborted) break;
    try {
      const position = entry.position ?? Math.min(10000, options.startPosition + index);
      options.update(entry.id, { position });
      let fileId = entry.fileId;
      if (!fileId) {
        options.update(entry.id, { status: "uploading", error: undefined, progress: 0 });
        fileId = await options.upload(entry.file, value => options.update(entry.id, { progress: value }));
        options.update(entry.id, { fileId, progress: 100 });
      }
      if (options.signal?.aborted) break;
      options.update(entry.id, { status: "saving", error: undefined });
      const item = await options.save(entry, fileId, position);
      options.saved(item);
      options.update(entry.id, { status: "saved", progress: 100 });
      succeeded++;
    } catch (error) {
      if (options.signal?.aborted) break;
      options.update(entry.id, { status: "error", error: error instanceof Error ? error.message : "Upload failed. Please retry." });
      failed++;
    }
  }
  return { succeeded, failed };
}
