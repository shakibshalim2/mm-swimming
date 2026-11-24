// Product listing filters: read them from the URL and build links back to /products.
// No server-only imports, so client components can use these too.
import type { CategoryData, ProductFilters, ProductSort } from "@/lib/catalog";

export type SearchParams = Record<string, string | string[] | undefined>;

export const SORT_OPTIONS: { value: ProductSort; label: string }[] = [
  { value: "default", label: "Default" },
  { value: "price-asc", label: "Price: Low to High" },
  { value: "price-desc", label: "Price: High to Low" },
  { value: "name", label: "Name: A–Z" },
];

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function toInt(v: string | undefined) {
  if (!v) return undefined;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

export function parseFilters(sp: SearchParams): ProductFilters {
  const sort = first(sp.sort) as ProductSort | undefined;
  let min = toInt(first(sp.min));
  let max = toInt(first(sp.max));
  // Visitor typed the range the wrong way round
  if (min !== undefined && max !== undefined && min > max) [min, max] = [max, min];
  return {
    q: first(sp.q)?.trim().slice(0, 100) || undefined,
    category: first(sp.category)?.slice(0, 100) || undefined,
    min,
    max,
    sort: sort && SORT_OPTIONS.some((o) => o.value === sort) ? sort : "default",
    page: toInt(first(sp.page)) ?? 1,
  };
}

export function buildHref(filters: ProductFilters, change: Partial<ProductFilters>) {
  const next = { ...filters, ...change };
  const params = new URLSearchParams();
  if (next.q) params.set("q", next.q);
  if (next.category) params.set("category", next.category);
  if (next.min !== undefined) params.set("min", String(next.min));
  if (next.max !== undefined) params.set("max", String(next.max));
  if (next.sort && next.sort !== "default") params.set("sort", next.sort);
  if (next.page && next.page > 1) params.set("page", String(next.page));
  const qs = params.toString();
  return qs ? `/products?${qs}` : "/products";
}

/** How many filters (category, price, search) are switched on. */
export function activeFilterCount(f: ProductFilters) {
  return [f.category, f.q, f.min !== undefined || f.max !== undefined].filter(Boolean).length;
}

/**
 * Categories shoppers can browse: the ones that hold products and have no
 * sub-categories. Anything the admin adds shows up here once it has products.
 */
export function shopCategories(categories: CategoryData[]) {
  return categories.filter((c) => c.productCount > 0 && !categories.some((x) => x.parentId === c.id));
}
