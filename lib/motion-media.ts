export type MotionMedia = { id: string; title: string; caption: string; kind: "image" | "video"; url: string; poster: string; featured: boolean; position: number };
export function motionImage(url: string, width = 640) {
  if (!url.startsWith("https://")) return url;
  const parsed = new URL(url);
  if (parsed.hostname !== "ik.imagekit.io") return url;
  parsed.searchParams.set("tr", `w-${width},q-75,f-auto`);
  return parsed.toString();
}
export function motionVideo(url: string, width = 640) {
  if (!url.startsWith("https://")) return url;
  const parsed = new URL(url);
  if (parsed.hostname !== "ik.imagekit.io") return url;
  if (!/\.(mp4|mov)$/i.test(parsed.pathname)) parsed.pathname += "/ik-video.mp4";
  parsed.searchParams.set("tr", `w-${width},q-50,f-mp4`);
  return parsed.toString();
}
