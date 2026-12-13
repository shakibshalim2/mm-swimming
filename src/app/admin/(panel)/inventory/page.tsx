import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { InventoryRow, type StockRow } from "@/components/admin/inventory-row";
import { LOW_STOCK } from "@/lib/inventory";
import { Card, PageHeader, inputClass } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { daysAgo } from "@/lib/overview/range";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Inventory" };

const FILTERS = {
  all: { en: "All", bn: "সব" },
  low: { en: `Low (≤${LOW_STOCK})`, bn: `কম আছে (≤${LOW_STOCK})` },
  out: { en: "Out of stock", bn: "স্টক নেই" },
} as const;
type Filter = keyof typeof FILTERS;

/** Stock of every product and option, with what sold in the last 30 days. */
export default async function InventoryPage(props: { searchParams: Promise<{ f?: string; q?: string }> }) {
  const [, lang] = await Promise.all([requirePermissionPage("products"), getAdminLang()]);
  const t = makeT(lang);
  const sp = await props.searchParams;
  const filter: Filter = sp.f && sp.f in FILTERS ? (sp.f as Filter) : "all";
  const q = sp.q?.trim().slice(0, 100);

  const [products, sold] = await Promise.all([
    prisma.product.findMany({
      where: q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {},
      orderBy: { name: "asc" },
      select: {
        id: true,
        name: true,
        sku: true,
        stock: true,
        inStock: true,
        images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
        variants: { orderBy: { sortOrder: "asc" }, select: { id: true, name: true, sku: true, stock: true, inStock: true, imageUrl: true } },
      },
    }),
    prisma.orderItem.groupBy({
      by: ["productId", "variantId"],
      where: { order: { createdAt: { gte: daysAgo(30) }, status: { notIn: ["CANCELLED", "RETURNED"] } } },
      _sum: { quantity: true },
    }),
  ]);
  const soldOf = (p: number, v: number | null) => sold.find((s) => s.productId === p && s.variantId === v)?._sum.quantity ?? 0;

  const all: StockRow[] = products.flatMap((p): StockRow[] =>
    p.variants.length
      ? p.variants.map((v) => ({ key: `v${v.id}`, productId: p.id, variantId: v.id, name: p.name.split("|")[0].trim(), option: v.name, sku: v.sku, image: v.imageUrl ?? p.images[0]?.url ?? null, stock: v.stock, inStock: v.inStock, sold30: soldOf(p.id, v.id) }))
      : [{ key: `p${p.id}`, productId: p.id, variantId: null, name: p.name.split("|")[0].trim(), option: null, sku: p.sku, image: p.images[0]?.url ?? null, stock: p.stock, inStock: p.inStock, sold30: soldOf(p.id, null) }],
  );
  const isOut = (r: StockRow) => !r.inStock || r.stock === 0;
  const isLow = (r: StockRow) => !isOut(r) && r.stock <= LOW_STOCK;
  const rows = filter === "out" ? all.filter(isOut) : filter === "low" ? all.filter(isLow) : all;
  const counts = { all: all.length, low: all.filter(isLow).length, out: all.filter(isOut).length };

  return (
    <>
      <PageHeader title={t("Inventory", "স্টক")} description={t("Stock of every product and option. Change it right here.", "প্রতিটি প্রোডাক্ট ও অপশনের স্টক। এখান থেকেই স্টক বদলানো যায়।")} />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav className="flex gap-2 overflow-x-auto [scrollbar-width:none]" aria-label={t("Filter", "ফিল্টার")}>
          {(Object.keys(FILTERS) as Filter[]).map((k) => (
            <Link
              key={k}
              href={`/admin/inventory?${new URLSearchParams({ ...(k === "all" ? {} : { f: k }), ...(q ? { q } : {}) })}`}
              className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold", filter === k ? "bg-ocean text-white" : "bg-card ring-1 ring-border hover:ring-ocean/40")}
            >
              {FILTERS[k][lang]} <span className="opacity-70">({counts[k]})</span>
            </Link>
          ))}
        </nav>
        <Form action="/admin/inventory" className="relative lg:w-80">
          {filter !== "all" && <input type="hidden" name="f" value={filter} />}
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} placeholder={t("Name or code…", "নাম বা কোড…")} aria-label={t("Search", "খুঁজুন")} className={cn(inputClass, "pl-9")} />
        </Form>
      </div>
      <Card className="overflow-hidden">
        <div className="hidden grid-cols-[auto_2fr_0.8fr_0.8fr_1.6fr] gap-3 border-b bg-muted/40 px-5 py-2.5 text-xs font-semibold text-muted-foreground md:grid">
          <span className="w-12" />
          <span>{t("Product", "প্রোডাক্ট")}</span>
          <span>{t("Status", "অবস্থা")}</span>
          <span>{t("Sold in 30 days", "৩০ দিনে বিক্রি")}</span>
          <span>{t("Stock", "স্টক")}</span>
        </div>
        {rows.length === 0 ? (
          <p className="p-10 text-center font-bangla text-muted-foreground">{t("Nothing found.", "কিছু পাওয়া যায়নি।")}</p>
        ) : (
          <ul className="divide-y">
            {rows.map((r) => (
              <InventoryRow key={r.key} r={r} />
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
