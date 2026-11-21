import "server-only";
import { createHmac, randomUUID } from "node:crypto";
export function imagekitConfig() {
  const publicKey = process.env.IMAGEKIT_PUBLIC_KEY || "";
  const privateKey = process.env.IMAGEKIT_PRIVATE_KEY || "";
  const endpoint = (process.env.IMAGEKIT_URL_ENDPOINT || "").replace(/\/$/, "");
  return { publicKey, privateKey, endpoint, configured: Boolean(publicKey && privateKey) };
}
export function uploadAuthentication() {
  const config = imagekitConfig();
  if (!config.configured) throw new Error("ImageKit is not configured.");
  const token = randomUUID(); const expire = Math.floor(Date.now() / 1000) + 600;
  return { token, expire, signature: createHmac("sha1", config.privateKey).update(token + expire).digest("hex"), publicKey: config.publicKey };
}
export async function verifiedImagekitFile(fileId: string) {
  const config = imagekitConfig();
  if (!config.configured) throw new Error("ImageKit is not configured.");
  const response = await fetch(`https://api.imagekit.io/v1/files/${encodeURIComponent(fileId)}/details`, { headers: { Authorization: `Basic ${Buffer.from(config.privateKey + ":").toString("base64")}` }, cache: "no-store", signal: AbortSignal.timeout(15000) });
  if (!response.ok) throw new Error("Could not verify the uploaded file.");
  const file = await response.json();
  const url = new URL(String(file.url));
  // The authenticated details API identifies this account's file. Its normal
  // ImageKit URL is valid even if an old optional endpoint setting is present.
  const validEndpoint = url.hostname === "ik.imagekit.io" || Boolean(config.endpoint && url.href.startsWith(config.endpoint + "/"));
  if (!String(file.filePath).startsWith("/hume-motion/") || url.protocol !== "https:" || !validEndpoint) throw new Error("Unexpected gallery file.");
  const kind = file.fileType === "image" ? "image" : String(file.mime || "").startsWith("video/") || /\.(mp4|webm|mov)$/i.test(file.name) ? "video" : null;
  if (!kind) throw new Error("Upload an image or video.");
  return { url: String(file.url), kind: kind as "image" | "video", poster: kind === "video" ? String(file.thumbnailUrl || file.thumbnail || "") : String(file.url) };
}
