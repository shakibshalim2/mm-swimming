"use client";

import { useState, useTransition } from "react";
import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Copy, ExternalLink, Loader2, Trash2, X } from "lucide-react";
import { bulkProducts, duplicateProduct } from "@/app/admin/actions/products";
import { Button } from "@/components/ui/button";
import { effectivePrice, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { useT } from "./prefs";
import { showResult } from "./orders-table";
import { Card, Pill, inputClass } from "./ui";

export type ProductRow = {
  id: number;
  name: string;
  slug: string;
  sku: string | null;
  image: string | null;
  price: number;
  salePrice: number | null;
  stock: number;
  inStock: boolean;
  isActive: boolean;
  isFeatured: boolean;
  categoryName: string | null;
  variantCount: number;
  orderCount: number;
};

type BulkAction = "activate" | "deactivate" | "in-stock" | "out-of-stock" | "feature" | "unfeature" | "category";

const BULK_OPTIONS: { value: BulkAction; label: { en: string; bn: string } }[] = [
  { value: "activate", label: { en: "Show on website", bn: "ওয়েবসাইটে দেখান" } },
  { value: "deactivate", label: { en: "Hide from website", bn: "ওয়েবসাইট থেকে লুকান" } },
  { value: "in-stock", label: { en: "Mark in stock", bn: "স্টকে আছে করুন" } },
  { value: "out-of-stock", label: { en: "Mark out of stock", bn: "স্টক শেষ করুন" } },
  { value: "feature", label: { en: "Feature on home page", bn: "হোম পেজে দেখান" } },
  { value: "unfeature", label: { en: "Remove from featured", bn: "হোম পেজ থেকে সরান" } },
  { value: "category", label: { en: "Move to category…", bn: "ক্যাটাগরি বদলান…" } },
];

export function ProductsTable({
  products,
  categories,
  canDelete,
}: {
  products: ProductRow[];
  categories: { id: number; name: string; parentId: number | null }[];
  canDelete: boolean;
}) {
  const router = useRouter();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [action, setAction] = useState<BulkAction>("activate");
  const [categoryId, setCategoryId] = useState<string>("");
  const [pending, startTransition] = useTransition();
  const t = useT();
  const [running, setRunning] = useState<string | null>(null);

  const ids = products.map((p) => p.id);
  const selectedIds = [...selected].filter((id) => ids.includes(id));
  const allSelected = products.length > 0 && selectedIds.length === products.length;
  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const run = (name: string, fn: () => Promise<{ ok: boolean; message: string; id?: number }>, after?: (r: { id?: number }) => void) => {
    setRunning(name);
    startTransition(async () => {
      try {
        const result = await fn();
        showResult(result);
        if (result.ok) after?.(result);
      } catch {
        showResult({ ok: false, message: t("Something went wrong", "কিছু একটা সমস্যা হয়েছে") });
      } finally {
        setRunning(null);
      }
    });
  };
  const spin = (name: string) => (pending && running === name ? <Loader2 className="animate-spin" /> : null);

  if (products.length === 0) {
    return <Card className="p-12 text-center text-sm text-muted-foreground">{t("No products found.", "কোনো প্রোডাক্ট পাওয়া যায়নি।")}</Card>;
  }

  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex items-center gap-3 border-b bg-muted/50 px-3 py-2 text-xs font-semibold tracking-wide text-muted-foreground uppercase">
          <input
            type="checkbox"
            checked={allSelected}
            onChange={() => setSelected(allSelected ? new Set() : new Set(ids))}
            aria-label={t("Select all", "সব বাছুন")}
            className="size-4 accent-[var(--ocean)]"
          />
          <span className="flex-1">{t("Product", "প্রোডাক্ট")}</span>
          <span className="hidden w-28 text-right sm:block">{t("Price", "দাম")}</span>
          <span className="hidden w-32 md:block">{t("Status", "অবস্থা")}</span>
          <span className="w-20 text-right">{t("Actions", "কাজ")}</span>
        </div>
        <ul className="divide-y">
          {products.map((p) => (
            <li key={p.id} className={cn("flex items-center gap-3 px-3 py-2.5", selected.has(p.id) && "bg-secondary/60", !p.isActive && "opacity-70")}>
              <input
                type="checkbox"
                checked={selected.has(p.id)}
                onChange={() => toggle(p.id)}
                aria-label={t(`Select ${p.name}`, `${p.name} বাছুন`)}
                className="size-4 shrink-0 accent-[var(--ocean)]"
              />
              <Link href={`/admin/products/${p.id}`} className="flex min-w-0 flex-1 items-center gap-3">
                <span className="relative size-12 shrink-0 overflow-hidden rounded-md border bg-white">
                  {p.image && <Image src={p.image} alt="" fill sizes="48px" className="object-contain p-0.5" />}
                </span>
                <span className="min-w-0">
                  <span className="line-clamp-2 text-sm font-semibold hover:text-ocean">{p.name}</span>
                  <span className="block text-xs text-muted-foreground">
                    {[p.sku, p.categoryName ?? t("No category", "ক্যাটাগরি নেই"), p.variantCount ? t(`${p.variantCount} options`, `${p.variantCount}টি অপশন`) : null, t(`${p.orderCount} sold lines`, `${p.orderCount} বার বিক্রি`)]
                      .filter(Boolean)
                      .join(" · ")}
                  </span>
                  <span className="mt-1 flex flex-wrap gap-1 md:hidden">
                    <Pill tone={p.isActive ? "green" : "neutral"}>{p.isActive ? t("Visible", "চালু") : t("Hidden", "লুকানো")}</Pill>
                    {!p.inStock && <Pill tone="red">{t("Out of stock", "স্টক শেষ")}</Pill>}
                    <span className="text-xs font-bold sm:hidden">{formatPrice(effectivePrice(p))}</span>
                  </span>
                </span>
              </Link>
              <span className="hidden w-28 text-right text-sm sm:block">
                <span className="font-bold">{formatPrice(effectivePrice(p))}</span>
                {p.salePrice !== null && <span className="block text-xs text-muted-foreground line-through">{formatPrice(p.price)}</span>}
              </span>
              <span className="hidden w-32 flex-wrap gap-1 md:flex">
                <Pill tone={p.isActive ? "green" : "neutral"}>{p.isActive ? t("Visible", "চালু") : t("Hidden", "লুকানো")}</Pill>
                {!p.inStock && <Pill tone="red">{t("Out of stock", "স্টক শেষ")}</Pill>}
                {p.isFeatured && <Pill tone="amber">{t("Featured", "হোমে দেখানো")}</Pill>}
              </span>
              <span className="flex w-20 justify-end gap-1">
                <button
                  type="button"
                  title={t("Duplicate", "কপি বানান")}
                  className="grid size-8 place-items-center rounded-md hover:bg-muted"
                  disabled={pending}
                  onClick={() => run(`dup-${p.id}`, () => duplicateProduct(p.id), (r) => r.id && router.push(`/admin/products/${r.id}`))}
                >
                  {spin(`dup-${p.id}`) ?? <Copy className="size-4" />}
                </button>
                <a href={`/products/${p.slug}`} target="_blank" title={t("View on website", "ওয়েবসাইটে দেখুন")} className="grid size-8 place-items-center rounded-md hover:bg-muted">
                  <ExternalLink className="size-4" />
                </a>
              </span>
            </li>
          ))}
        </ul>
      </Card>

      {selectedIds.length > 0 && (
        <>
          <div className="fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-40 border-t bg-white/95 shadow-[0_-8px_24px_rgb(0_0_0/0.08)] backdrop-blur lg:bottom-0 lg:left-64 xl:left-72">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 p-3 md:px-6">
              <span className="flex items-center gap-2 text-sm font-bold">
                <button type="button" onClick={() => setSelected(new Set())} aria-label={t("Clear selection", "বাছাই মুছুন")} className="rounded-sm p-1 hover:bg-muted">
                  <X className="size-4" />
                </button>
                {t(`${selectedIds.length} selected`, `${selectedIds.length}টি বাছাই`)}
              </span>
              <select value={action} onChange={(e) => setAction(e.target.value as BulkAction)} className={cn(inputClass, "w-52")} aria-label={t("Bulk action", "একসাথে কাজ")}>
                {BULK_OPTIONS.map((o) => <option key={o.value} value={o.value}>{t(o.label.en, o.label.bn)}</option>)}
              </select>
              {action === "category" && (
                <select value={categoryId} onChange={(e) => setCategoryId(e.target.value)} className={cn(inputClass, "w-48")} aria-label={t("Category", "ক্যাটাগরি")}>
                  <option value="">{t("No category", "ক্যাটাগরি নেই")}</option>
                  {categories.map((c) => <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>)}
                </select>
              )}
              <Button
                size="sm"
                className="h-9"
                disabled={pending}
                onClick={() =>
                  run("bulk", () =>
                    bulkProducts({ ids: selectedIds, action, categoryId: action === "category" && categoryId ? Number(categoryId) : null }),
                  )
                }
              >
                {spin("bulk")} {t("Apply", "প্রয়োগ করুন")}
              </Button>
              {canDelete && (
              <div className="ml-auto">
                <ConfirmButton
                  title={t(`Delete ${selectedIds.length} products?`, `${selectedIds.length} টি প্রোডাক্ট ডিলিট করবেন?`)}
                  description={t(
                    "Old orders stay as they are, but the product cannot be brought back. To only hide it, use “Hide from website”.",
                    "প্রোডাক্ট ডিলিট হলে আগের অর্ডারগুলো ঠিক থাকবে, কিন্তু প্রোডাক্টটি আর ফেরত আনা যাবে না। শুধু লুকাতে চাইলে “ওয়েবসাইট থেকে লুকান” ব্যবহার করুন।",
                  )}
                  onConfirm={() => run("delete", () => bulkProducts({ ids: selectedIds, action: "delete" }), () => setSelected(new Set()))}
                  disabled={pending}
                >
                  {spin("delete") ?? <Trash2 />} {t("Delete", "ডিলিট")}
                </ConfirmButton>
              </div>
              )}
            </div>
          </div>
          <div className="h-20" aria-hidden="true" />
        </>
      )}
    </>
  );
}
