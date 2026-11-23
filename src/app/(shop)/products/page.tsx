import { Suspense } from "react";
import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { ChevronLeft, ChevronRight, SlidersHorizontal } from "lucide-react";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/product-card";
import { SortSelect } from "@/components/shop/sort-select";
import { getCategories, getProducts, type CategoryData, type ProductFilters, type ProductSort } from "@/lib/catalog";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  title: "Products",
  description: "Swimming pool equipment, cleaning accessories, underwater lights, pool chemicals and water purifiers.",
};

type SearchParams = Record<string, string | string[] | undefined>;

const SORTS: ProductSort[] = ["default", "price-asc", "price-desc", "name"];

function first(v: string | string[] | undefined) {
  return Array.isArray(v) ? v[0] : v;
}

function toInt(v: string | undefined) {
  if (!v) return undefined;
  const n = Number.parseInt(v, 10);
  return Number.isFinite(n) && n >= 0 ? n : undefined;
}

function parseFilters(sp: SearchParams): ProductFilters {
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
    sort: sort && SORTS.includes(sort) ? sort : "default",
    page: toInt(first(sp.page)) ?? 1,
  };
}

function buildHref(filters: ProductFilters, change: Partial<ProductFilters>) {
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

export default function ProductsPage(props: PageProps<"/products">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-8 md:py-10">
      <Suspense fallback={<CatalogFallback />}>
        <Catalog searchParams={props.searchParams} />
      </Suspense>
    </div>
  );
}

function CatalogFallback() {
  return (
    <>
      <div className="mb-6 h-8 w-56 animate-pulse rounded bg-muted" />
      <ProductGridSkeleton count={12} />
    </>
  );
}

async function Catalog({ searchParams }: { searchParams: Promise<SearchParams> }) {
  const filters = parseFilters(await searchParams);
  const [result, categories] = await Promise.all([getProducts(filters), getCategories()]);
  const activeCategory = categories.find((c) => c.slug === filters.category);
  const heading = filters.q
    ? `"${filters.q}" এর জন্য ফলাফল`
    : (activeCategory?.name ?? "All Products");

  return (
    <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
      <aside className="lg:sticky lg:top-36 lg:self-start">
        <details className="group rounded-md border bg-card lg:open:border-transparent" open>
          <summary className="flex cursor-pointer items-center gap-2 p-3 font-bold text-ocean-deep lg:hidden">
            <SlidersHorizontal className="size-4" /> Filters
          </summary>
          <div className="space-y-6 p-3 pt-0 lg:p-0">
            <CategoryFilter categories={categories} filters={filters} />
            <PriceFilter filters={filters} />
          </div>
        </details>
      </aside>

      <section aria-labelledby="catalog-heading">
        <div className="mb-5 flex flex-wrap items-center justify-between gap-3 border-b pb-4">
          <div>
            <h1 id="catalog-heading" className="text-2xl font-extrabold text-ocean-deep">
              {heading}
            </h1>
            <p className="text-sm text-muted-foreground">{result.total} টি প্রোডাক্ট</p>
          </div>
          <SortSelect value={filters.sort ?? "default"} />
        </div>

        {result.products.length === 0 ? (
          <div className="rounded-md border border-dashed p-12 text-center">
            <p className="font-semibold">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
            <p className="mt-1 text-sm text-muted-foreground">অন্য কিছু লিখে খুঁজুন অথবা ফিল্টার পরিবর্তন করুন।</p>
            <Link href="/products" className="mt-4 inline-block font-semibold text-ocean hover:underline">
              সব প্রোডাক্ট দেখুন
            </Link>
          </div>
        ) : (
          <ProductGrid products={result.products} />
        )}

        {result.pageCount > 1 && (
          <nav className="mt-10 flex items-center justify-center gap-1" aria-label="Pagination">
            <PageLink
              href={buildHref(filters, { page: result.page - 1 })}
              disabled={result.page <= 1}
              label="Previous page"
            >
              <ChevronLeft className="size-4" />
            </PageLink>
            {Array.from({ length: result.pageCount }, (_, i) => i + 1).map((n) => (
              <Link
                key={n}
                href={buildHref(filters, { page: n })}
                aria-current={n === result.page ? "page" : undefined}
                className={cn(
                  "grid size-9 place-items-center rounded-md border text-sm font-semibold",
                  n === result.page ? "border-ocean bg-ocean text-white" : "bg-card hover:border-ocean",
                )}
              >
                {n}
              </Link>
            ))}
            <PageLink
              href={buildHref(filters, { page: result.page + 1 })}
              disabled={result.page >= result.pageCount}
              label="Next page"
            >
              <ChevronRight className="size-4" />
            </PageLink>
          </nav>
        )}
      </section>
    </div>
  );
}

function PageLink({
  href,
  disabled,
  label,
  children,
}: {
  href: string;
  disabled: boolean;
  label: string;
  children: React.ReactNode;
}) {
  if (disabled) {
    return (
      <span className="grid size-9 place-items-center rounded-md border text-muted-foreground/50" aria-hidden="true">
        {children}
      </span>
    );
  }
  return (
    <Link href={href} aria-label={label} className="grid size-9 place-items-center rounded-md border bg-card hover:border-ocean">
      {children}
    </Link>
  );
}

function CategoryFilter({ categories, filters }: { categories: CategoryData[]; filters: ProductFilters }) {
  const parents = categories.filter((c) => c.parentId === null);
  const linkClass = (active: boolean) =>
    cn(
      "flex items-center justify-between rounded-sm px-2 py-1.5 text-sm hover:bg-secondary",
      active ? "bg-secondary font-bold text-ocean" : "text-foreground",
    );

  return (
    <div>
      <h2 className="mb-2 text-sm font-bold tracking-wider text-ocean-deep uppercase">Categories</h2>
      <ul className="space-y-0.5">
        <li>
          <Link href={buildHref(filters, { category: undefined, page: 1 })} className={linkClass(!filters.category)}>
            All Products
          </Link>
        </li>
        {parents.map((p) => (
          <li key={p.id}>
            <Link href={buildHref(filters, { category: p.slug, page: 1 })} className={linkClass(filters.category === p.slug)}>
              <span>{p.name}</span>
              <span className="text-xs text-muted-foreground">{p.productCount}</span>
            </Link>
            <ul className="ml-3 border-l pl-2">
              {categories
                .filter((c) => c.parentId === p.id)
                .map((c) => (
                  <li key={c.id}>
                    <Link
                      href={buildHref(filters, { category: c.slug, page: 1 })}
                      className={linkClass(filters.category === c.slug)}
                    >
                      <span>{c.name}</span>
                      <span className="text-xs text-muted-foreground">{c.productCount}</span>
                    </Link>
                  </li>
                ))}
            </ul>
          </li>
        ))}
      </ul>
    </div>
  );
}

function PriceFilter({ filters }: { filters: ProductFilters }) {
  const inputClass =
    "h-9 w-full rounded-md border border-input bg-white px-2.5 text-sm outline-none focus:border-ring focus:ring-3 focus:ring-ring/20";
  return (
    <div>
      <h2 className="mb-2 text-sm font-bold tracking-wider text-ocean-deep uppercase">Price Range (৳)</h2>
      <Form action="/products" className="space-y-2">
        {filters.q && <input type="hidden" name="q" value={filters.q} />}
        {filters.category && <input type="hidden" name="category" value={filters.category} />}
        {filters.sort && filters.sort !== "default" && <input type="hidden" name="sort" value={filters.sort} />}
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor="price-min">Minimum price</label>
          <input id="price-min" name="min" type="number" min={0} inputMode="numeric" placeholder="Min" defaultValue={filters.min} className={inputClass} />
          <span className="text-muted-foreground">–</span>
          <label className="sr-only" htmlFor="price-max">Maximum price</label>
          <input id="price-max" name="max" type="number" min={0} inputMode="numeric" placeholder="Max" defaultValue={filters.max} className={inputClass} />
        </div>
        <button type="submit" className="h-9 w-full rounded-md bg-ocean text-sm font-semibold text-white hover:bg-ocean-deep">
          Apply
        </button>
        {(filters.min !== undefined || filters.max !== undefined) && (
          <Link href={buildHref(filters, { min: undefined, max: undefined, page: 1 })} className="block text-center text-xs font-semibold text-ocean hover:underline">
            Clear price
          </Link>
        )}
      </Form>
    </div>
  );
}
