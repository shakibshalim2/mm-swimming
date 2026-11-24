import Link from "next/link";
import type { CategoryData, ProductFilters } from "@/lib/catalog";
import { buildHref, shopCategories } from "@/lib/catalog-filters";
import { cn } from "@/lib/utils";

const chip = (active: boolean) =>
  cn(
    "shrink-0 snap-start rounded-full border px-3.5 py-2 text-sm font-semibold whitespace-nowrap",
    active ? "border-ocean bg-ocean text-white" : "bg-white text-ocean-deep",
  );

/** One-tap category switcher for phones and tablets (scrolls sideways). */
export function CategoryChips({ categories, filters }: { categories: CategoryData[]; filters: ProductFilters }) {
  const cats = shopCategories(categories);
  if (cats.length < 2) return null;
  return (
    <nav aria-label="Categories" className="-mx-4 mb-4 lg:hidden">
      <ul className="flex snap-x scroll-px-4 gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none]">
        <li className="contents">
          <Link href={buildHref(filters, { category: undefined, page: 1 })} className={chip(!filters.category)}>
            All
          </Link>
        </li>
        {cats.map((c) => (
          <li key={c.id} className="contents">
            <Link href={buildHref(filters, { category: c.slug, page: 1 })} className={chip(filters.category === c.slug)}>
              {c.name} <span className="opacity-70">({c.productCount})</span>
            </Link>
          </li>
        ))}
      </ul>
    </nav>
  );
}
