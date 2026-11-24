import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/product-card";
import { ActiveFilters } from "@/components/shop/catalog/active-filters";
import { CategoryChips } from "@/components/shop/catalog/category-chips";
import { CategoryFilter } from "@/components/shop/catalog/category-filter";
import { FilterSheet } from "@/components/shop/catalog/filter-sheet";
import { Pagination } from "@/components/shop/catalog/pagination";
import { PriceFilter } from "@/components/shop/catalog/price-filter";
import { SortSelect } from "@/components/shop/catalog/sort-select";
import { getCategories, getProducts } from "@/lib/catalog";
import { activeFilterCount, parseFilters, type SearchParams } from "@/lib/catalog-filters";

export const metadata: Metadata = {
  title: "Products",
  description: "Swimming pool equipment, cleaning accessories, underwater lights, pool chemicals and water purifiers.",
};

export default function ProductsPage(props: PageProps<"/products">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-10">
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
  const heading = filters.q ? `"${filters.q}" এর জন্য ফলাফল` : (activeCategory?.name ?? "All Products");

  return (
    <div className="grid gap-8 lg:grid-cols-[250px_1fr]">
      {/* Desktop sidebar */}
      <aside className="hidden lg:sticky lg:top-36 lg:block lg:self-start">
        <div className="space-y-6">
          <CategoryFilter categories={categories} filters={filters} />
          <PriceFilter filters={filters} idPrefix="side-price" />
        </div>
      </aside>

      <section aria-labelledby="catalog-heading" className="min-w-0">
        <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
          <div className="min-w-0">
            <h1 id="catalog-heading" className="text-xl font-extrabold break-words text-ocean-deep sm:text-2xl">
              {heading}
            </h1>
            <p className="text-sm text-muted-foreground">{result.total} টি প্রোডাক্ট</p>
          </div>
          <div className="hidden lg:block">
            <SortSelect value={filters.sort ?? "default"} />
          </div>
        </div>

        <CategoryChips categories={categories} filters={filters} />

        {/* Phone / tablet toolbar */}
        <div className="mb-4 grid grid-cols-[auto_1fr] gap-2 lg:hidden">
          <FilterSheet activeCount={activeFilterCount(filters)}>
            <CategoryFilter categories={categories} filters={filters} />
            <PriceFilter filters={filters} idPrefix="sheet-price" />
          </FilterSheet>
          <SortSelect value={filters.sort ?? "default"} />
        </div>

        <ActiveFilters categories={categories} filters={filters} />

        {result.products.length === 0 ? (
          <div className="rounded-md border border-dashed p-10 text-center">
            <p className="font-semibold">কোনো প্রোডাক্ট পাওয়া যায়নি</p>
            <p className="mt-1 text-sm text-muted-foreground">অন্য কিছু লিখে খুঁজুন অথবা ফিল্টার পরিবর্তন করুন।</p>
            <Link href="/products" className="mt-4 inline-block font-semibold text-ocean hover:underline">
              সব প্রোডাক্ট দেখুন
            </Link>
          </div>
        ) : (
          <ProductGrid products={result.products} />
        )}

        <Pagination filters={filters} page={result.page} pageCount={result.pageCount} />
      </section>
    </div>
  );
}
