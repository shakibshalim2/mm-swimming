"use client";

import { useState } from "react";
import Image from "next/image";
import Link from "next/link";
import { Check, ImageOff, Loader2 } from "lucide-react";
import { updateStock } from "@/app/admin/actions/inventory";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { LOW_STOCK } from "@/lib/inventory";
import { useT } from "./prefs";
import { useAction } from "./use-action";

export type StockRow = {
  key: string;
  productId: number;
  variantId: number | null;
  name: string;
  option: string | null;
  sku: string | null;
  image: string | null;
  stock: number;
  inStock: boolean;
  sold30: number;
};

/** One product/option with its stock editable in place. */
export function InventoryRow({ r }: { r: StockRow }) {
  const [stock, setStock] = useState(String(r.stock));
  const [inStock, setInStock] = useState(r.inStock);
  const { run, busy, pending } = useAction();
  const t = useT();
  const dirty = Number(stock) !== r.stock || inStock !== r.inStock;
  const level = !r.inStock || r.stock === 0 ? "out" : r.stock <= LOW_STOCK ? "low" : "ok";

  return (
    <li className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 px-4 py-3 text-sm md:grid-cols-[auto_2fr_0.8fr_0.8fr_1.6fr] md:px-5">
      <span className="relative grid size-12 place-items-center overflow-hidden rounded-xl bg-shallow">
        {r.image ? <Image src={r.image} alt="" fill sizes="48px" className="object-contain p-1 mix-blend-multiply" /> : <ImageOff className="size-4 text-muted-foreground" />}
      </span>
      <div className="min-w-0">
        <Link href={`/admin/products/${r.productId}`} className="line-clamp-1 font-semibold text-ocean-deep hover:text-ocean hover:underline">
          {r.name}
        </Link>
        <p className="text-xs text-muted-foreground">
          {r.option && <span className="font-semibold text-foreground/80">{r.option} · </span>}
          {r.sku ?? "—"}
        </p>
      </div>
      <span className="col-span-2 flex items-center justify-between md:col-span-1 md:block">
        <span className="text-xs text-muted-foreground md:hidden">{t("Status", "অবস্থা")}</span>
        <span
          className={cn(
            "rounded-full px-2.5 py-0.5 text-xs font-semibold",
            level === "out" ? "bg-rose-50 text-rose-700" : level === "low" ? "bg-amber-50 text-amber-800" : "bg-emerald-50 text-emerald-700",
          )}
        >
          {level === "out" ? t("Out of stock", "স্টক নেই") : level === "low" ? t("Low", "কম আছে") : t("In stock", "আছে")}
        </span>
      </span>
      <span className="col-span-2 flex items-center justify-between md:col-span-1 md:block">
        <span className="text-xs text-muted-foreground md:hidden">{t("Sold in 30 days", "৩০ দিনে বিক্রি")}</span>
        <span className="font-semibold">{t(`${r.sold30} pcs`, `${r.sold30} পিস`)}</span>
      </span>
      <form
        className="col-span-2 flex items-center gap-2 md:col-span-1"
        onSubmit={(e) => {
          e.preventDefault();
          run("save", () => updateStock({ productId: r.productId, variantId: r.variantId, stock: Number(stock) || 0, inStock }));
        }}
      >
        <input
          type="number"
          min={0}
          value={stock}
          onChange={(e) => setStock(e.target.value)}
          aria-label={t(`${r.name} stock`, `${r.name} স্টক`)}
          className="h-9 w-24 rounded-lg border border-input bg-white px-2.5 text-base outline-none focus:border-ocean sm:text-sm"
        />
        <label className="flex items-center gap-1.5 text-xs font-semibold">
          <Switch checked={inStock} onCheckedChange={setInStock} aria-label={t("On sale", "বিক্রি চালু")} /> {t("On sale", "বিক্রি চালু")}
        </label>
        <button
          type="submit"
          disabled={!dirty || pending}
          className="ml-auto grid size-9 place-items-center rounded-lg bg-ocean text-white disabled:bg-muted disabled:text-muted-foreground"
          aria-label={t("Save", "সেভ")}
        >
          {busy("save") ? <Loader2 className="size-4 animate-spin" /> : <Check className="size-4" />}
        </button>
      </form>
    </li>
  );
}
