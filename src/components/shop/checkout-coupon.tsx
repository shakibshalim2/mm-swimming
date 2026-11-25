"use client";

import { useState, useTransition } from "react";
import { Loader2, TicketPercent, X } from "lucide-react";
import { applyCoupon } from "@/app/(shop)/checkout/actions";
import { formatPrice } from "@/lib/format";

export type AppliedCoupon = { code: string; discount: number; forSubtotal: number };
type Item = { productId: number; variantId: number | null; quantity: number };

/** "কুপন কোড আছে?" — checks the code on the server; the order is re-checked again when placed. */
export function CheckoutCoupon({
  items,
  subtotal,
  applied,
  onChange,
}: {
  items: Item[];
  subtotal: number;
  applied: AppliedCoupon | null;
  onChange: (c: AppliedCoupon | null) => void;
}) {
  const [open, setOpen] = useState(false);
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  const apply = () => {
    if (!code.trim()) return;
    setError(null);
    start(async () => {
      const r = await applyCoupon({ code, items });
      if (r.ok) {
        onChange({ code: r.code, discount: r.discount, forSubtotal: subtotal });
        setCode("");
      } else setError(r.error);
    });
  };

  if (applied) {
    const stale = applied.forSubtotal !== subtotal;
    return (
      <div className="flex items-center justify-between gap-2 rounded-md bg-emerald-50 px-3 py-2 text-sm text-emerald-800">
        <span className="flex items-center gap-1.5 font-semibold">
          <TicketPercent className="size-4" /> {applied.code}
          {stale ? <span className="font-normal">(কার্ট বদলেছে, অর্ডারের সময় হিসাব হবে)</span> : <span>−{formatPrice(applied.discount)}</span>}
        </span>
        <button type="button" onClick={() => onChange(null)} className="rounded p-1 hover:bg-emerald-100" aria-label="কুপন সরান">
          <X className="size-4" />
        </button>
      </div>
    );
  }

  if (!open) {
    return (
      <button type="button" onClick={() => setOpen(true)} className="flex items-center gap-1.5 text-sm font-semibold text-ocean hover:underline">
        <TicketPercent className="size-4" /> কুপন কোড আছে?
      </button>
    );
  }

  return (
    <div>
      <div className="flex gap-2">
        <input
          value={code}
          onChange={(e) => setCode(e.target.value.toUpperCase())}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              apply();
            }
          }}
          maxLength={30}
          placeholder="কুপন কোড"
          aria-label="কুপন কোড"
          className="h-10 min-w-0 flex-1 rounded-md border border-input bg-white px-3 font-mono text-base uppercase outline-none focus:border-ring sm:text-sm"
        />
        <button type="button" onClick={apply} disabled={pending || !code.trim()} className="h-10 shrink-0 rounded-md bg-ocean px-4 text-sm font-semibold text-white disabled:opacity-50">
          {pending ? <Loader2 className="size-4 animate-spin" /> : "Apply"}
        </button>
      </div>
      {error && <p className="mt-1.5 text-xs font-semibold text-destructive">{error}</p>}
    </div>
  );
}
