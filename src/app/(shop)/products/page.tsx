import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { SlidersHorizontal } from "lucide-react";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/product-card";
import { ActiveFilters } from "@/components/shop/catalog/active-filters";
import { CategoryChips } from "@/components/shop/catalog/category-chips";
import { CategoryFilter } from "@/components/shop/catalog/category-filter";
import { FilterSheet } from "@/components/shop/catalog/filter-sheet";
import { Pagination } from "@/components/shop/catalog/pagination";
import { PriceFilter } from "@/components/shop/catalog/price-filter";
import { SortSelect } from "@/components/shop/catalog/sort-select";
import { PageFaq } from "@/components/shop/faq/faq-section";
import { getCategories, getDeliveryTime, getProducts } from "@/lib/catalog";
import { activeFilterCount, parseFilters, type SearchParams } from "@/lib/catalog-filters";
import { site } from "@/config/site";
import { baseOpenGraph } from "@/lib/seo";

const description = "Swimming pool equipment, cleaning accessories, underwater lights, pool chemicals and water purifiers.";

/** Category pages get their own title + canonical; searches, price filters and sorts stay out of Google. */
export async function generateMetadata(props: PageProps<"/products">): Promise<Metadata> {
  const sp = await props.searchParams;
  const f = parseFilters(sp);
  const category = f.category ? (await getCategories()).find((c) => c.slug === f.category) : undefined;
  const title = category ? category.name : "Products";
  const canonical = category ? `/products?category=${category.slug}` : "/products";
  const filtered = Object.keys(sp).some((k) => k !== "category");
  return {
    title,
    description: category ? `${category.name} - ${description}` : description,
    alternates: { canonical },
    openGraph: { ...baseOpenGraph, url: canonical, title: `${title} | ${site.shortName}` },
    ...(filtered ? { robots: { index: false, follow: true } } : {}),
  };
}

export default function ProductsPage(props: PageProps<"/products">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-10">
      <Suspense fallback={<CatalogFallback />}>
        <Catalog searchParams={props.searchParams} />
      </Suspense>
      <Suspense fallback={null}>
        <PageFaq ids={["order", "delivery"]} className="mt-6 border-t px-0" />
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
  const [result, categories, delivery] = await Promise.all([getProducts(filters), getCategories(), getDeliveryTime()]);
  const activeCategory = categories.find((c) => c.slug === filters.category);
  const heading = filters.q ? `"${filters.q}" এর জন্য ফলাফল` : (activeCategory?.name ?? "All Products");

  return (
    <div className="grid gap-8 lg:grid-cols-[264px_1fr]">
      {/* Desktop sidebar */}
      {/* Sticky under the header; capped to the screen height so the price box never gets cut off — the body scrolls instead */}
      <aside className="hidden lg:sticky lg:top-40 lg:block lg:self-start" aria-label="Filters">
        <div className="flex max-h-[calc(100dvh-11rem)] flex-col overflow-hidden rounded-2xl bg-white shadow-[0_0_0_1px_var(--border)]">
          <div className="flex shrink-0 items-center justify-between border-b px-5 py-3">
            <p className="flex items-center gap-2 font-semibold text-ocean-deep">
              <SlidersHorizontal className="size-4 text-ocean" /> Filter
            </p>
            {activeFilterCount(filters) > 0 && (
              <Link href="/products" className="text-sm font-semibold text-ocean hover:underline">
                Clear all
              </Link>
            )}
          </div>
          <div className="min-h-0 space-y-4 divide-y overflow-y-auto overscroll-contain p-3 [scrollbar-color:var(--border)_transparent] [scrollbar-width:thin] [&>*+*]:pt-4">
            <CategoryFilter categories={categories} filters={filters} />
            <PriceFilter filters={filters} idPrefix="side-price" />
          </div>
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
          <ProductGrid products={result.products} delivery={delivery} />
        )}

        <Pagination filters={filters} page={result.page} pageCount={result.pageCount} />
      </section>
    </div>
  );
}
