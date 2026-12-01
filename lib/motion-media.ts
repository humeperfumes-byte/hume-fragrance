export const motionGroups = [{id:"production",label:"Production"},{id:"perfumes",label:"Perfumes & Aesthetics"},{id:"shipping",label:"Shipping & More"}] as const;
export type MotionGroup = typeof motionGroups[number]["id"];
export function groupMotionItems(items: MotionMedia[]) { return motionGroups.map(group=>({...group,items:items.filter(item=>(item.galleryGroup || "production")===group.id).sort((a,b)=>a.position-b.position).slice(0,20)})); }
export type MotionMedia = { galleryGroup?: MotionGroup; id: string; title: string; caption: string; kind: "image" | "video"; url: string; poster: string; featured: boolean; position: number };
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
