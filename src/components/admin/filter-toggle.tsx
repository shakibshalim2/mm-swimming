"use client";

import { useState } from "react";
import { ChevronDown, SlidersHorizontal } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "./prefs";

/** Phones: extra filters fold away behind a button. Large screens: always shown. */
export function FilterToggle({ active, children, className }: { active: number; children: React.ReactNode; className?: string }) {
  const [open, setOpen] = useState(active > 0);
  const t = useT();
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        aria-expanded={open}
        className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border bg-card px-3.5 text-sm font-semibold text-ocean-deep lg:hidden"
      >
        <SlidersHorizontal className="size-4" /> {t("Filters", "ফিল্টার")}
        {active > 0 && <span className="grid size-5 place-items-center rounded-full bg-ocean text-[0.7rem] text-white">{active}</span>}
        <ChevronDown className={cn("size-4 transition-transform", open && "rotate-180")} />
      </button>
      <div className={cn(open ? "grid" : "hidden", "lg:contents", className)}>{children}</div>
    </>
  );
}
