import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import type { ProductFilters } from "@/lib/catalog";
import { buildHref } from "@/lib/catalog-filters";
import { cn } from "@/lib/utils";

const box = "grid size-10 place-items-center rounded-md border text-sm font-semibold sm:size-9";

/** Page numbers to show: first, last and the two around the current page; null = "…". */
function pageWindow(page: number, count: number): (number | null)[] {
  const keep = new Set([1, count, page - 1, page, page + 1].filter((n) => n >= 1 && n <= count));
  const sorted = [...keep].sort((a, b) => a - b);
  return sorted.flatMap((n, i) => (i > 0 && n - sorted[i - 1] > 1 ? [null, n] : [n]));
}

export function Pagination({ filters, page, pageCount }: { filters: ProductFilters; page: number; pageCount: number }) {
  if (pageCount <= 1) return null;
  return (
    <nav className="mt-10 flex items-center justify-center gap-1" aria-label="Pagination">
      <Arrow href={page > 1 ? buildHref(filters, { page: page - 1 }) : null} label="Previous page">
        <ChevronLeft className="size-4" />
      </Arrow>
      {pageWindow(page, pageCount).map((n, i) =>
        n === null ? (
          <span key={`gap-${i}`} className="px-1 text-muted-foreground">…</span>
        ) : (
          <Link
            key={n}
            href={buildHref(filters, { page: n })}
            aria-current={n === page ? "page" : undefined}
            className={cn(box, n === page ? "border-ocean bg-ocean text-white" : "bg-card hover:border-ocean")}
          >
            {n}
          </Link>
        ),
      )}
      <Arrow href={page < pageCount ? buildHref(filters, { page: page + 1 }) : null} label="Next page">
        <ChevronRight className="size-4" />
      </Arrow>
    </nav>
  );
}

function Arrow({ href, label, children }: { href: string | null; label: string; children: React.ReactNode }) {
  if (!href) return <span className={cn(box, "text-muted-foreground/50")} aria-hidden="true">{children}</span>;
  return (
    <Link href={href} aria-label={label} className={cn(box, "bg-card hover:border-ocean")}>
      {children}
    </Link>
  );
}
