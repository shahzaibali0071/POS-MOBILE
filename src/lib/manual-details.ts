// Specifications and highlights typed in the admin panel. They replace the official ones for
// that product (the POS brand/model/category rows always stay on top). Stored as one private
// JSON file in Blob; pages read it through a cache that every save refreshes.

export type ManualDetails = { specs: [string, string][]; features: string[]; updatedAt: string };
export type ManualDetailsMap = Record<string, ManualDetails>;

export const DETAILS_PATH = "admin/product-details.json";
export const DETAILS_TAG = "product-details";
export const LIMITS = { specs: 30, features: 12, label: 40, value: 120, feature: 160 };

const tidy = (s: unknown, max: number) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, max);

/** Cleans what the admin form sends: trims, drops empty rows and duplicate labels, enforces limits. */
export function cleanDetails(specs: unknown, features: unknown): { specs: [string, string][]; features: string[] } | { error: string } {
  if (!Array.isArray(specs) || !Array.isArray(features)) return { error: "Invalid form data." };
  const outSpecs: [string, string][] = [];
  const seen = new Set<string>();
  for (const row of specs) {
    const label = tidy(Array.isArray(row) ? row[0] : "", LIMITS.label);
    const value = tidy(Array.isArray(row) ? row[1] : "", LIMITS.value);
    // A name with no value is an unused suggested field: skip it. A value needs a name.
    if (!value) continue;
    if (!label) return { error: `Give the value "${value}" a name.` };
    if (seen.has(label.toLowerCase())) continue;
    seen.add(label.toLowerCase());
    outSpecs.push([label, value]);
  }
  const outFeatures = [...new Set(features.map((f) => tidy(f, LIMITS.feature)).filter(Boolean))];
  if (outSpecs.length > LIMITS.specs) return { error: `Up to ${LIMITS.specs} specifications.` };
  if (outFeatures.length > LIMITS.features) return { error: `Up to ${LIMITS.features} highlights.` };
  return { specs: outSpecs, features: outFeatures };
}

/** What the shop shows: POS rows first, then the admin's list if there is one, else the official list. */
export function displayDetails(
  p: { baseSpecs: [string, string][]; specs: [string, string][]; features: string[] },
  manual: ManualDetails | undefined,
): { specs: [string, string][]; features: string[] } {
  if (!manual) return { specs: p.specs, features: p.features };
  const base = new Set(p.baseSpecs.map(([k]) => k.toLowerCase()));
  return { specs: [...p.baseSpecs, ...manual.specs.filter(([k]) => !base.has(k.toLowerCase()))], features: manual.features };
}
