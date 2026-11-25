"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

type Unit = "ft" | "m";
const LITRES_PER = { ft: 28.3168, m: 1000 } as const; // litres in one cubic foot / metre
// Granular chlorine (calcium hypochlorite) is about 65% available chlorine: 1 ppm = 1 mg per litre.
const gramsFor = (litres: number, ppm: number) => (litres * ppm) / 0.65 / 1000;

const fmt = (n: number) => Math.round(n).toLocaleString("en-IN");
const weight = (g: number) => (g >= 1000 ? `${(g / 1000).toFixed(g >= 10000 ? 0 : 1)} কেজি` : `${fmt(g)} গ্রাম`);

const fieldClass =
  "h-12 w-full rounded-lg border border-input bg-white px-3 text-base font-semibold text-ocean-deep outline-none focus-visible:border-ocean focus-visible:ring-3 focus-visible:ring-ring/40";

/** Works out pool volume and an approximate chlorine dose. */
export function PoolCalculator() {
  const [unit, setUnit] = useState<Unit>("ft");
  const [size, setSize] = useState({ length: "30", width: "15", depth: "5" });

  const nums = [size.length, size.width, size.depth].map((v) => Math.max(0, Number.parseFloat(v) || 0));
  const litres = nums[0] * nums[1] * nums[2] * LITRES_PER[unit];
  const ready = litres > 0;

  const switchUnit = (u: Unit) => {
    if (u === unit) return;
    const k = u === "m" ? 0.3048 : 1 / 0.3048;
    setSize((s) => ({
      length: String(+(Number(s.length || 0) * k).toFixed(1)),
      width: String(+(Number(s.width || 0) * k).toFixed(1)),
      depth: String(+(Number(s.depth || 0) * k).toFixed(1)),
    }));
    setUnit(u);
  };

  const fields = [
    { key: "length", label: "দৈর্ঘ্য" },
    { key: "width", label: "প্রস্থ" },
    { key: "depth", label: "গড় গভীরতা" },
  ] as const;

  return (
    <div className="rounded-2xl bg-white p-5 shadow-[0_0_0_1px_var(--border),0_20px_40px_-24px_rgb(10_53_84/0.35)] sm:p-7">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-semibold text-ocean-deep">পুলের মাপ দিন</p>
        <div role="group" aria-label="Unit" className="inline-flex rounded-full bg-shallow p-1 text-sm font-semibold">
          {(["ft", "m"] as const).map((u) => (
            <button
              key={u}
              type="button"
              aria-pressed={unit === u}
              onClick={() => switchUnit(u)}
              className={cn("rounded-full px-3.5 py-1.5 transition-colors", unit === u ? "bg-ocean text-white" : "text-ocean-deep hover:text-ocean")}
            >
              {u === "ft" ? "ফুট" : "মিটার"}
            </button>
          ))}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-3 gap-2 sm:gap-3">
        {fields.map((f) => (
          <label key={f.key} className="block">
            <span className="mb-1 block text-sm text-muted-foreground">{f.label}</span>
            <input
              type="number"
              inputMode="decimal"
              min={0}
              step="0.1"
              value={size[f.key]}
              onChange={(e) => setSize((s) => ({ ...s, [f.key]: e.target.value }))}
              className={fieldClass}
            />
          </label>
        ))}
      </div>

      <dl className="mt-6 grid gap-px overflow-hidden rounded-xl bg-border sm:grid-cols-3" aria-live="polite">
        <div className="bg-ocean p-4 text-white">
          <dt className="text-sm text-white/80">পানি লাগবে</dt>
          <dd className="font-display mt-1 text-2xl font-bold">{ready ? `${fmt(litres)} লিটার` : "-"}</dd>
        </div>
        <div className="bg-shallow p-4">
          <dt className="text-sm text-muted-foreground">নিয়মিত ক্লোরিন (২ ppm)</dt>
          <dd className="font-display mt-1 text-2xl font-bold text-ocean-deep">{ready ? weight(gramsFor(litres, 2)) : "-"}</dd>
        </div>
        <div className="bg-shallow p-4">
          <dt className="text-sm text-muted-foreground">শক ট্রিটমেন্ট (১০ ppm)</dt>
          <dd className="font-display mt-1 text-2xl font-bold text-ocean-deep">{ready ? weight(gramsFor(litres, 10)) : "-"}</dd>
        </div>
      </dl>
      <p className="mt-3 font-bangla text-sm leading-relaxed text-muted-foreground">
        ৬৫% গ্রানুলার ক্লোরিন ধরে আনুমানিক হিসাব। পানি টেস্ট করে এবং প্রোডাক্টের লেবেল দেখে মাত্রা ঠিক করুন।
      </p>
    </div>
  );
}
