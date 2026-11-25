import Link from "next/link";
import type { CategoryData, ProductFilters } from "@/lib/catalog";
import { buildHref } from "@/lib/catalog-filters";
import { cn } from "@/lib/utils";

const linkClass = (active: boolean, child = false) =>
  cn(
    "flex items-center justify-between gap-2 rounded-lg px-3 py-2.5 text-[0.95rem] transition-colors lg:py-1.5",
    child && "pl-7",
    active ? "bg-ocean font-semibold text-white" : "text-foreground/85 hover:bg-shallow hover:text-ocean-deep",
  );

function CategoryLink({ cat, filters, child }: { cat: CategoryData; filters: ProductFilters; child?: boolean }) {
  const active = filters.category === cat.slug;
  return (
    <Link href={buildHref(filters, { category: cat.slug, page: 1 })} aria-current={active ? "true" : undefined} className={linkClass(active, child)}>
      <span className={cn("relative", child && "before:absolute before:top-1/2 before:-left-3.5 before:size-1.5 before:-translate-y-1/2 before:rounded-full before:bg-aqua")}>
        {cat.name}
      </span>
      <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", active ? "bg-white/20 text-white" : "bg-muted text-muted-foreground")}>
        {cat.productCount}
      </span>
    </Link>
  );
}

/** Category tree from the database. Empty categories stay hidden until they get products. */
export function CategoryFilter({ categories, filters }: { categories: CategoryData[]; filters: ProductFilters }) {
  const visible = categories.filter((c) => c.productCount > 0);
  const parents = visible.filter((c) => c.parentId === null || !visible.some((p) => p.id === c.parentId));

  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold text-muted-foreground">Category</h2>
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
                <ul className="mt-0.5 space-y-0.5">
                  {children.map((c) => (
                    <li key={c.id}>
                      <CategoryLink cat={c} filters={filters} child />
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
