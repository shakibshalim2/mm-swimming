import Link from "next/link";
import { X } from "lucide-react";
import type { CategoryData, ProductFilters } from "@/lib/catalog";
import { buildHref } from "@/lib/catalog-filters";
import { formatPrice } from "@/lib/format";

/** Removable tags for the filters that are switched on, plus "Clear all". */
export function ActiveFilters({ categories, filters }: { categories: CategoryData[]; filters: ProductFilters }) {
  const tags: { label: string; href: string }[] = [];
  const cat = categories.find((c) => c.slug === filters.category);
  if (cat) tags.push({ label: cat.name, href: buildHref(filters, { category: undefined, page: 1 }) });
  if (filters.q) tags.push({ label: `"${filters.q}"`, href: buildHref(filters, { q: undefined, page: 1 }) });
  if (filters.min !== undefined || filters.max !== undefined) {
    const label =
      filters.min !== undefined && filters.max !== undefined
        ? `${formatPrice(filters.min)} – ${formatPrice(filters.max)}`
        : filters.min !== undefined
          ? `${formatPrice(filters.min)}+`
          : `≤ ${formatPrice(filters.max!)}`;
    tags.push({ label, href: buildHref(filters, { min: undefined, max: undefined, page: 1 }) });
  }
  if (tags.length === 0) return null;

  return (
    <div className="mb-4 flex flex-wrap items-center gap-2">
      {tags.map((t) => (
        <Link
          key={t.label}
          href={t.href}
          aria-label={`Remove filter ${t.label}`}
          className="inline-flex items-center gap-1 rounded-full bg-secondary py-1 pr-2 pl-3 text-xs font-semibold text-ocean-deep hover:bg-ocean/15"
        >
          {t.label} <X className="size-3.5" />
        </Link>
      ))}
      {tags.length > 1 && (
        <Link href={buildHref({ sort: filters.sort }, {})} className="text-xs font-semibold text-sale hover:underline">
          Clear all
        </Link>
      )}
    </div>
  );
}
