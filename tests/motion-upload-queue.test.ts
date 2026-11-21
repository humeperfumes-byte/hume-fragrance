import assert from "node:assert/strict";
import test from "node:test";
import { runMotionUploadQueue, validateMotionFile, type MotionUploadEntry } from "../lib/motion-upload-queue";

test("batch uploads continue after failures, and retries reuse uploaded file IDs and skip saved files", async () => {
  const entries: MotionUploadEntry[] = ["one", "two", "three"].map(id => ({ id, file: new File(["photo"], `${id}.jpg`, { type: "image/jpeg" }), title: id, caption: "", featured: false, status: "queued", progress: 0 }));
  const uploads: string[] = []; const saved: string[] = []; const positions: number[] = [];
  let fail = true;
  const options = {
    startPosition: 4,
    upload: async (file: File) => { uploads.push(file.name); if (file.name === "two.jpg" && fail) throw new Error("Network interrupted"); return file.name; },
    save: async (entry: MotionUploadEntry, fileId: string, position: number) => { if (entry.id === "one" && fail) throw new Error("Database temporarily unavailable"); positions.push(position); return fileId; },
    update: (id: string, changes: Partial<MotionUploadEntry>) => Object.assign(entries.find(entry => entry.id === id)!, changes),
    saved: (id: string) => { saved.push(id); },
  };
  assert.deepEqual(await runMotionUploadQueue(entries, options), { succeeded: 1, failed: 2 });
  assert.equal(entries[0].fileId, "one.jpg");
  assert.equal(entries[0].status, "error");
  assert.equal(entries[2].status, "saved");
  fail = false;
  options.startPosition = 50;
  assert.deepEqual(await runMotionUploadQueue(entries, options), { succeeded: 2, failed: 0 });
  assert.deepEqual(uploads, ["one.jpg", "two.jpg", "three.jpg", "two.jpg"]);
  assert.deepEqual(saved, ["three.jpg", "one.jpg", "two.jpg"]);
  assert.equal(new Set(saved).size, 3);
  assert.deepEqual(positions, [6, 4, 5]);
});

test("batch upload respects cancellation before starting another file", async () => {
  const controller = new AbortController(); controller.abort();
  const entries: MotionUploadEntry[] = [{ id: "one", file: new File(["photo"], "one.jpg"), title: "one", caption: "", featured: false, status: "queued", progress: 0 }];
  const result = await runMotionUploadQueue(entries, {
    startPosition: 0, signal: controller.signal,
    upload: async () => { throw new Error("Must not upload"); }, save: async () => { throw new Error("Must not save"); }, update: () => { throw new Error("Must not update"); }, saved: () => { throw new Error("Must not finish"); },
  });
  assert.deepEqual(result, { succeeded: 0, failed: 0 });
});

test("batch selection validates each file's type and individual size", () => {
  assert.equal(validateMotionFile({ type: "image/jpeg", size: 25 * 1024 * 1024 }), null);
  assert.match(validateMotionFile({ type: "image/jpeg", size: 25 * 1024 * 1024 + 1 })!, /25 MB/);
  assert.equal(validateMotionFile({ type: "video/mp4", size: 100 * 1024 * 1024 }), null);
  assert.match(validateMotionFile({ type: "text/html", size: 10 })!, /Choose/);
});
