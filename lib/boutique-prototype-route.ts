import { stripRegionPrefix } from "./region-routing";

export function isBoutiquePrototypePath(pathname: string): boolean {
  return stripRegionPrefix(pathname).pathWithoutPrefix.replace(/\/$/, "") === "/boutique";
}
