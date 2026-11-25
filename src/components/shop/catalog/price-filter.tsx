import Form from "next/form";
import Link from "next/link";
import type { ProductFilters } from "@/lib/catalog";
import { buildHref } from "@/lib/catalog-filters";

const inputClass =
  "h-11 w-full min-w-0 rounded-lg border border-input bg-white pr-2 pl-7 text-base outline-none focus:border-ocean focus:ring-3 focus:ring-ring/20 lg:h-10 lg:text-sm";

const PRESETS = [
  { label: "৳1,000 এর নিচে", max: 1000 },
  { label: "৳1,000 – ৳5,000", min: 1000, max: 5000 },
  { label: "৳5,000 এর বেশি", min: 5000 },
];

/** `idPrefix` keeps input ids unique when the filter renders twice (sidebar + mobile sheet). */
export function PriceFilter({
  filters,
  idPrefix,
}: {
  filters: ProductFilters;
  idPrefix: string;
}) {
  const hasPrice = filters.min !== undefined || filters.max !== undefined;
  return (
    <div>
      <h2 className="mb-2 text-sm font-semibold text-muted-foreground">
        Price
      </h2>
      <div className="mb-3 space-y-0.5">
        {PRESETS.map((p) => {
          const active = filters.min === p.min && filters.max === p.max;
          return (
            <Link
              key={p.label}
              href={buildHref(filters, { min: p.min, max: p.max, page: 1 })}
              aria-current={active ? "true" : undefined}
              className={`flex items-center gap-3 rounded-lg px-3 py-2.5 text-[0.95rem] transition-colors lg:py-1.5 ${active ? "font-semibold text-ocean" : "text-foreground/85 hover:bg-shallow"}`}
            >
              <span
                className={`grid size-[18px] place-items-center rounded-full border-2 ${active ? "border-ocean" : "border-input"}`}
                aria-hidden="true"
              >
                {active && <span className="size-2 rounded-full bg-ocean" />}
              </span>
              {p.label}
            </Link>
          );
        })}
      </div>
      <Form action="/products" className="space-y-2">
        {filters.q && <input type="hidden" name="q" value={filters.q} />}
        {filters.category && (
          <input type="hidden" name="category" value={filters.category} />
        )}
        {filters.sort && filters.sort !== "default" && (
          <input type="hidden" name="sort" value={filters.sort} />
        )}
        <div className="flex items-center gap-2">
          <label className="sr-only" htmlFor={`${idPrefix}-min`}>
            Minimum price
          </label>
          <span className="relative w-full">
            <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
              ৳
            </span>
            <input
              id={`${idPrefix}-min`}
              name="min"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Min"
              defaultValue={filters.min}
              className={inputClass}
            />
          </span>
          <span className="text-muted-foreground">–</span>
          <label className="sr-only" htmlFor={`${idPrefix}-max`}>
            Maximum price
          </label>
          <span className="relative w-full">
            <span className="pointer-events-none absolute top-1/2 left-2.5 -translate-y-1/2 text-sm text-muted-foreground">
              ৳
            </span>
            <input
              id={`${idPrefix}-max`}
              name="max"
              type="number"
              min={0}
              inputMode="numeric"
              placeholder="Max"
              defaultValue={filters.max}
              className={inputClass}
            />
          </span>
        </div>
        <button
          type="submit"
          className="h-11 w-full rounded-lg border border-ocean/40 text-sm font-semibold text-ocean transition-colors hover:bg-ocean hover:text-white lg:h-10"
        >
          Apply price
        </button>
        {hasPrice && (
          <Link
            href={buildHref(filters, {
              min: undefined,
              max: undefined,
              page: 1,
            })}
            className="block py-1 text-center text-xs font-semibold text-ocean hover:underline"
          >
            Clear price
          </Link>
        )}
      </Form>
    </div>
  );
}
