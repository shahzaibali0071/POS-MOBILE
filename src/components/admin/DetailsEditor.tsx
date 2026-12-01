"use client";

import { useState } from "react";
import { resetDetails, saveDetails } from "@/app/admin/actions";
import { LIMITS } from "@/lib/manual-details";

/** Common spec names per category, offered as empty rows to fill in. */
const SPEC_HINTS: Record<string, string[]> = {
  earbuds: ["Bluetooth Version", "Battery Life", "Charging Port", "Driver Size", "Water Resistance", "Microphone"],
  handsfree: ["Connector", "Cable Length", "Microphone", "Driver Size"],
  chargers: ["Output", "Ports", "Input", "Fast Charging", "Cable Included"],
  cables: ["Connector", "Length", "Max Output", "Data Speed", "Material"],
  "power-banks": ["Capacity", "Output", "Ports", "Input", "Weight"],
  audio: ["Output Power", "Bluetooth Version", "Battery Life", "Connectivity"],
  "smart-watches": ["Display", "Battery Life", "Water Resistance", "Bluetooth Calling", "Compatibility"],
  computer: ["Connectivity", "Compatibility", "Dimensions"],
  mobiles: ["Display", "RAM / Storage", "Battery", "Camera", "PTA Approved"],
  accessories: ["Material", "Compatibility", "Color"],
};

type Props = {
  pid: string;
  category: string;
  base: [string, string][];
  official: { specs: [string, string][]; features: string[] };
  manual: { specs: [string, string][]; features: string[]; updatedAt: string } | null;
  onSaved: () => void;
};

export function DetailsEditor({ pid, category, base, official, manual, onSaved }: Props) {
  const start = manual ?? official;
  const [rows, setRows] = useState<[string, string][]>(() => (start.specs.length ? start.specs.map(([k, v]) => [k, v]) : [["", ""]]));
  const [features, setFeatures] = useState(start.features.join("\n"));
  const [busy, setBusy] = useState(false);
  const [note, setNote] = useState<{ ok: boolean; text: string } | null>(null);

  const setCell = (i: number, j: 0 | 1, v: string) => setRows((r) => r.map((row, k) => (k === i ? ((j === 0 ? [v, row[1]] : [row[0], v]) as [string, string]) : row)));
  const addHints = () => {
    const have = new Set([...base, ...rows].map(([k]) => k.toLowerCase()));
    const extra = (SPEC_HINTS[category] ?? SPEC_HINTS.accessories).filter((h) => !have.has(h.toLowerCase())).map((h) => [h, ""] as [string, string]);
    setRows((r) => [...r.filter(([k, v]) => k || v), ...extra]);
  };

  async function run(work: () => Promise<{ ok: boolean; error?: string }>, done: string) {
    setBusy(true);
    setNote(null);
    try {
      const r = await work();
      setNote(r.ok ? { ok: true, text: done } : { ok: false, text: r.error ?? "Could not save." });
      if (r.ok) onSaved();
    } catch {
      setNote({ ok: false, text: "Something went wrong. Check your connection and try again." });
    } finally {
      setBusy(false);
    }
  }

  const save = () =>
    run(
      async () => {
        const r = await saveDetails(Number(pid), rows.filter(([k, v]) => k.trim() || v.trim()), features.split("\n"));
        return r.ok ? { ok: true } : { ok: false, error: r.error };
      },
      "Saved. The product page shows these now.",
    );

  const reset = () => {
    if (!window.confirm("Remove your specs and highlights for this product and show the official ones again?")) return;
    run(
      async () => {
        const r = await resetDetails(Number(pid));
        if (r.ok) {
          setRows(official.specs.length ? official.specs.map(([k, v]) => [k, v]) : [["", ""]]);
          setFeatures(official.features.join("\n"));
        }
        return r.ok ? { ok: true } : { ok: false, error: r.error };
      },
      "Back to the official specs.",
    );
  };

  const field = "field min-h-10 text-sm";

  return (
    <div className="space-y-4 text-sm">
      <p className="text-muted">
        {manual
          ? `You edited these on ${new Date(manual.updatedAt).toLocaleDateString()}. They replace the official specs.`
          : official.specs.length || official.features.length
            ? "Filled in from the brand's official site. Change anything and save."
            : "No official specs found for this product. Add them here."}
      </p>

      {base.length > 0 && (
        <dl className="divide-y divide-black/10 rounded-xl bg-tile px-3">
          {base.map(([k, v]) => (
            <div key={k} className="flex justify-between gap-4 py-2">
              <dt className="text-muted">{k}</dt>
              <dd className="font-medium">{v} <span className="text-xs text-muted">(from POS)</span></dd>
            </div>
          ))}
        </dl>
      )}

      <fieldset disabled={busy} className="space-y-2">
        <legend className="mb-1 font-medium">Specifications</legend>
        <p className="text-xs text-muted">Rows left without a value are not shown on the site.</p>
        {rows.map(([k, v], i) => (
          <div key={i} className="grid grid-cols-[minmax(0,1fr)_minmax(0,1.4fr)_auto] gap-2">
            <input className={field} placeholder="Name, e.g. Length" value={k} maxLength={LIMITS.label} onChange={(e) => setCell(i, 0, e.target.value)} aria-label={`Specification ${i + 1} name`} />
            <input className={field} placeholder="Value, e.g. 1 metre" value={v} maxLength={LIMITS.value} onChange={(e) => setCell(i, 1, e.target.value)} aria-label={`Specification ${i + 1} value`} />
            <button type="button" onClick={() => setRows((r) => r.filter((_, j) => j !== i))} className="btn min-h-10 px-3 text-red-600 hover:bg-red-50" aria-label={`Remove specification ${i + 1}`}>
              ✕
            </button>
          </div>
        ))}
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setRows((r) => [...r, ["", ""]])} disabled={rows.length >= LIMITS.specs} className="btn min-h-10 ring-1 ring-black/15 hover:bg-black/5">
            Add row
          </button>
          <button type="button" onClick={addHints} className="btn min-h-10 ring-1 ring-black/15 hover:bg-black/5">
            Add common fields
          </button>
        </div>
      </fieldset>

      <label className="block">
        <span className="mb-1 block font-medium">Highlights (one per line, up to {LIMITS.features})</span>
        <textarea className="field py-2 text-sm" rows={6} value={features} disabled={busy} onChange={(e) => setFeatures(e.target.value)} placeholder={"65W super fast charging\nBraided, tangle-free cable"} />
      </label>

      <div className="flex flex-wrap gap-2">
        <button type="button" onClick={save} disabled={busy} className="btn bg-ink text-white hover:bg-black">
          {busy ? "Saving..." : "Save"}
        </button>
        {manual && (
          <button type="button" onClick={reset} disabled={busy} className="btn ring-1 ring-black/15 hover:bg-black/5">
            Reset to official
          </button>
        )}
      </div>
      {note && (
        <p className={`rounded-xl p-3 ${note.ok ? "bg-green-50 text-green-800" : "bg-red-50 text-red-700"}`} aria-live="polite">
          {note.text}
        </p>
      )}
    </div>
  );
}
