// Pulls specifications and feature bullets out of a brand's Shopify product description
// (body_html). Brands write these in different shapes, so this reads the common ones:
// tables, "Label: value" lines and plain bullet lists. Pure, so it is tested offline.

export type BrandDetails = { specs: [string, string][]; features: string[] };

export const MAX_SPECS = 16;
export const MAX_FEATURES = 8;

const ENTITIES: Record<string, string> = { amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ", ndash: "-", mdash: "-", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', deg: "°", times: "x" };

/** HTML fragment to plain, single-spaced text. */
export function toText(html: string): string {
  return html
    .replace(/<[^>]*>/g, " ")
    .replace(/&#x([0-9a-f]+);/gi, (_, h) => String.fromCodePoint(parseInt(h, 16)))
    .replace(/&#(\d+);/g, (_, d) => String.fromCodePoint(Number(d)))
    .replace(/&([a-z]+);/gi, (m, n) => ENTITIES[n.toLowerCase()] ?? m)
    .replace(/\s+/g, " ")
    .trim();
}

const clean = (s: string) => s.replace(/^[\s•●▪◦✓✔*\-–:]+|[\s:;,.–-]+$/g, "").trim();

/** A spec label looks like "Bluetooth Version" or "Battery (Case)": short, no sentence punctuation. */
const isLabel = (s: string) => s.length >= 2 && s.length <= 32 && !/[.!?]/.test(s) && s.split(" ").length <= 5;
// Values are short facts ("5.4", "400mAh & 15 hrs"); a long sentence after a colon is prose.
const isValue = (s: string) => s.length >= 1 && s.length <= 70 && s.split(" ").length <= 10;
// Marketing and policy lines that read like specs but are not, and template text a brand
// forgot to fill in ("mention specific amps if available").
const NOISE = /keyword|warranty claim|click here|shop now|buy now|order now|free delivery|cash on delivery|http|\bmention\b|\bspecify\b|if available|if known/i;
// Table header rows such as "Feature | Details".
const HEADER = /^(features?|specs?|specifications?|details?|description|value|item)$/i;

/** "5.4", "1 × USB, 1 × PD", "Bluetooth 5.4 stereo": short or numeric. Long phrases are selling points. */
const isFact = (v: string) => {
  const words = v.split(" ").length;
  return words <= 5 || (words <= 8 && /\d/.test(v));
};

export function parseBrandDetails(html: string | null | undefined): BrandDetails {
  const specs: [string, string][] = [];
  const features: string[] = [];
  if (!html) return { specs, features };
  const body = html.replace(/<(script|style)[\s\S]*?<\/\1>/gi, " ");
  const seen = new Set<string>();

  /** Returns true when the line was used (as a spec, a feature or deliberately skipped). */
  const addSpec = (rawLabel: string, rawValue: string) => {
    const label = clean(toText(rawLabel));
    const value = clean(toText(rawValue));
    const key = label.toLowerCase();
    if (!isLabel(label) || !isValue(value)) return false;
    if (NOISE.test(label + " " + value) || (HEADER.test(label) && HEADER.test(value))) return true;
    if (!isFact(value)) {
      // "Dual Interface: Compatible with both Micro USB and Type-C" is a selling point.
      addFeature(`${label}: ${value}`);
      return true;
    }
    if (seen.has(key) || specs.length >= MAX_SPECS) return true;
    seen.add(key);
    specs.push([label.replace(/^./, (c) => c.toUpperCase()), value]);
    return true;
  };
  function addFeature(raw: string) {
    const f = clean(toText(raw));
    if (f.length < 4 || f.length > 120 || NOISE.test(f) || features.length >= MAX_FEATURES || features.includes(f)) return;
    features.push(f);
  }

  // 1. Tables: two-cell rows are label/value.
  for (const [, row] of body.matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)) {
    const cells = [...row.matchAll(/<t[dh][^>]*>([\s\S]*?)<\/t[dh]>/gi)].map((m) => m[1]);
    if (cells.length === 2) addSpec(cells[0], cells[1]);
  }

  // 2. Line-like blocks (list items, paragraphs, <br>-separated lines).
  const blocks = body
    .replace(/<table[\s\S]*?<\/table>/gi, " ")
    .split(/<\/?(?:li|p|div|h[1-6]|tr|ul|ol)[^>]*>|<br\s*\/?>/i)
    .map((b) => b.trim())
    .filter(Boolean);
  for (const block of blocks) {
    const strong = /^\s*<(?:strong|b)[^>]*>([\s\S]*?)<\/(?:strong|b)>([\s\S]*)$/i.exec(block);
    if (strong && toText(strong[2])) {
      if (addSpec(strong[1], strong[2])) continue;
    }
    const text = toText(block);
    const colon = text.indexOf(":");
    if (colon > 0 && addSpec(text.slice(0, colon), text.slice(colon + 1))) continue;
  }

  // 3. Bullet points without a label are features.
  for (const [, li] of body.matchAll(/<li[^>]*>([\s\S]*?)<\/li>/gi)) {
    const text = toText(li);
    const colon = text.indexOf(":");
    if (colon > 0 && isLabel(clean(text.slice(0, colon)))) continue; // handled as a labelled line
    addFeature(li);
  }
  return { specs, features };
}

/** Official specs go after the POS's own (brand, model, category); POS labels win on clashes. */
export function mergeSpecs(pos: [string, string][], official: [string, string][]): [string, string][] {
  const have = new Set(pos.map(([k]) => k.toLowerCase()));
  return [...pos, ...official.filter(([k]) => !have.has(k.toLowerCase()))];
}
