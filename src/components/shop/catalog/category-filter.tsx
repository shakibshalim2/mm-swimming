import Link from "next/link";
import type { CategoryData, ProductFilters } from "@/lib/catalog";
import { buildHref } from "@/lib/catalog-filters";
import { cn } from "@/lib/utils";

const linkClass = (active: boolean) =>
  cn(
    "flex items-center justify-between gap-2 rounded-md px-2.5 py-2.5 text-sm hover:bg-secondary lg:py-1.5",
    active ? "bg-secondary font-bold text-ocean" : "text-foreground",
  );

function CategoryLink({ cat, filters }: { cat: CategoryData; filters: ProductFilters }) {
  return (
    <Link
      href={buildHref(filters, { category: cat.slug, page: 1 })}
      aria-current={filters.category === cat.slug ? "true" : undefined}
      className={linkClass(filters.category === cat.slug)}
    >
      <span>{cat.name}</span>
      <span className="rounded-full bg-muted px-2 text-xs text-muted-foreground">{cat.productCount}</span>
    </Link>
  );
}

/** Category tree from the database. Empty categories stay hidden until they get products. */
export function CategoryFilter({ categories, filters }: { categories: CategoryData[]; filters: ProductFilters }) {
  const visible = categories.filter((c) => c.productCount > 0);
  const parents = visible.filter((c) => c.parentId === null || !visible.some((p) => p.id === c.parentId));

  return (
    <div>
      <h2 className="mb-2 text-sm font-bold tracking-wider text-ocean-deep uppercase">Categories</h2>
      <ul className="space-y-0.5">
        <li>
          <Link href={buildHref(filters, { category: undefined, page: 1 })} className={linkClass(!filters.category)}>
            All Products
          </Link>
        </li>
        {parents.map((p) => {
          const children = visible.filter((c) => c.parentId === p.id);
          return (
            <li key={p.id}>
              <CategoryLink cat={p} filters={filters} />
              {children.length > 0 && (
                <ul className="ml-3 border-l pl-2">
                  {children.map((c) => (
                    <li key={c.id}>
                      <CategoryLink cat={c} filters={filters} />
                    </li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
