// Matches POS products to official brand catalog products by model code (e.g. "SC-308", "R-9").
// Pure functions so they can be tested without the network.

/** `image` is the main photo; `images` is the full official gallery (older snapshots may lack it). */
export type BrandProduct = { title: string; handle: string; skus: string[]; image: string | null; images?: string[]; body?: string };

export const MAX_GALLERY = 5;

/** File name of a Shopify image URL without query or size suffix ("_1000x1000"), for de-duplication. */
export const imageKey = (url: string) =>
  (url.split("?")[0].split("/").pop() ?? url).toLowerCase().replace(/_\d+x\d*(?=\.\w+$)/, "");

/**
 * Official gallery for one product: the chosen cover first, then the brand's other photos of
 * the same product, without duplicates, at most `max`. When the cover belongs to no catalog
 * product (hand-picked from elsewhere), the gallery is just the cover.
 */
/** The catalog product a photo belongs to (matched by file name), if any. */
export function ownerOf(photo: string, catalog: BrandProduct[]): BrandProduct | undefined {
  const key = imageKey(photo);
  return catalog.find((p) => [p.image ?? "", ...(p.images ?? [])].some((u) => u && imageKey(u) === key));
}

export function galleryFor(cover: string, catalog: BrandProduct[], max = MAX_GALLERY): string[] {
  const owner = ownerOf(cover, catalog);
  const seen = new Set<string>();
  const out: string[] = [];
  for (const u of [cover, ...(owner?.images ?? [])]) {
    const k = imageKey(u);
    if (!u || seen.has(k)) continue;
    seen.add(k);
    out.push(u);
    if (out.length >= max) break;
  }
  return out;
}

/** "SC-308", "sc 308", "SC308" -> "SC308"; "SC-308PD" stays distinct as "SC308PD". */
const joinCodes = (s: string) => s.toUpperCase().replace(/\b([A-Z]{1,5})[\s-]?(\d{1,5}[A-Z]{0,3})\b/g, "$1$2");

export function tokens(text: string): Set<string> {
  return new Set(joinCodes(text).split(/[^A-Z0-9]+/).filter(Boolean));
}

/** Model codes in a POS product: letter group + digits, like SC-308, PL-50C, R-9, WCG-10. */
export function modelCodes(text: string): string[] {
  return [...joinCodes(text).matchAll(/\b[A-Z]{1,5}\d{1,5}[A-Z]{0,3}\b/g)].map((m) => m[0]);
}

/**
 * The single catalog product carrying one of the codes, or null when there is no match or
 * more than one candidate (an ambiguous match would show the wrong item, so it is skipped).
 */
export function findMatch(codes: string[], catalog: BrandProduct[]): BrandProduct | null {
  for (const code of codes) {
    const hits = catalog.filter((p) => p.image && tokens([p.title, p.handle, ...p.skus].join(" ")).has(code));
    if (hits.length === 1) return hits[0];
  }
  return null;
}
