import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import type { T } from "@/lib/admin-i18n";
import { dhakaDaysAgo, type OrderFilters } from "@/lib/orders";
import { cn } from "@/lib/utils";
import { FilterToggle } from "./filter-toggle";
import { ORDER_SOURCES, ORDER_STATUSES, SOURCE_LABEL, STATUS_LABEL, inputClass, type OrderStatusValue } from "./ui";

type Href = (change: Partial<OrderFilters> & { page?: number }) => string;

const DOT: Record<OrderStatusValue | "ALL", string> = {
  ALL: "bg-ocean",
  PENDING: "bg-amber-500",
  CONFIRMED: "bg-sky-500",
  PROCESSING: "bg-indigo-500",
  SHIPPED: "bg-violet-500",
  DELIVERED: "bg-emerald-500",
  RETURNED: "bg-orange-500",
  CANCELLED: "bg-rose-500",
};

/** Status tabs. Phones: a 4-column grid of tiles; large screens: one row. */
export function StatusTabs({ filters, href, countBy, allCount, t }: { filters: OrderFilters; href: Href; countBy: Record<string, number>; allCount: number; t: T }) {
  const tabs = [{ key: "ALL" as const, label: t("All", "সব"), count: allCount }, ...ORDER_STATUSES.map((s) => ({ key: s, label: STATUS_LABEL[s], count: countBy[s] ?? 0 }))];
  return (
    <nav aria-label={t("Order status", "অর্ডারের স্ট্যাটাস")} className="mb-4 grid grid-cols-4 gap-2 sm:grid-cols-8 lg:flex lg:flex-wrap lg:gap-1.5">
      {tabs.map((t) => {
        const active = t.key === "ALL" ? !filters.status : filters.status === t.key;
        return (
          <Link
            key={t.key}
            href={href({ status: t.key === "ALL" ? undefined : t.key, page: 1 })}
            aria-current={active ? "true" : undefined}
            className={cn(
              "flex flex-col items-center gap-0.5 rounded-xl px-1 py-2 text-center ring-1 transition-colors lg:flex-row lg:gap-2 lg:rounded-full lg:px-4 lg:py-2",
              active ? "bg-ocean text-white ring-ocean" : "bg-white text-ocean-deep ring-border hover:ring-ocean/40",
            )}
          >
            <span className="text-base leading-none font-bold lg:order-2 lg:text-sm lg:font-semibold lg:opacity-80">{t.count}</span>
            <span className="flex items-center gap-1 text-[0.7rem] font-semibold lg:text-sm">
              <span className={cn("hidden size-2 rounded-full lg:inline-block", active ? "bg-white" : DOT[t.key])} />
              {t.label}
            </span>
          </Link>
        );
      })}
    </nav>
  );
}

/** Search + courier/source/date filters. Phones: only search shows until "ফিল্টার" is tapped. */
export function OrderFilterBar({ filters, href, t }: { filters: OrderFilters; href: Href; t: T }) {
  const today = dhakaDaysAgo(0);
  const presets = [
    { label: t("Today", "আজ"), from: today, to: today },
    { label: t("Yesterday", "গতকাল"), from: dhakaDaysAgo(1), to: dhakaDaysAgo(1) },
    { label: t("7 days", "৭ দিন"), from: dhakaDaysAgo(6), to: today },
    { label: t("30 days", "৩০ দিন"), from: dhakaDaysAgo(29), to: today },
  ];
  const extra = [filters.courier, filters.source, filters.from || filters.to].filter(Boolean).length;
  const hasFilters = !!(filters.q || extra);

  return (
    <div className="mb-4 rounded-2xl bg-card p-3 ring-1 ring-border/70">
      <Form action="/admin/orders" className="grid grid-cols-[1fr_auto] gap-2 lg:flex lg:flex-wrap lg:items-center">
        {filters.status && <input type="hidden" name="status" value={filters.status} />}
        <div className="relative lg:min-w-64 lg:flex-1">
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={filters.q} maxLength={100} placeholder={t("Order no, phone, name, tracking…", "অর্ডার নং, ফোন, নাম, ট্র্যাকিং…")} aria-label={t("Search orders", "অর্ডার খুঁজুন")} className={cn(inputClass, "pl-9")} />
        </div>
        <FilterToggle active={extra} className="col-span-2 grid-cols-2 gap-2">
          <select name="courier" defaultValue={filters.courier ?? ""} aria-label={t("Courier", "কুরিয়ার")} className={cn(inputClass, "lg:w-auto")}>
            <option value="">{t("All couriers", "সব কুরিয়ার")}</option>
            <option value="not-sent">{t("Not sent to courier", "কুরিয়ারে পাঠানো হয়নি")}</option>
            <option value="sent">{t("Sent to courier", "কুরিয়ারে পাঠানো হয়েছে")}</option>
          </select>
          <select name="source" defaultValue={filters.source ?? ""} aria-label={t("Order source", "অর্ডারের সোর্স")} className={cn(inputClass, "lg:w-auto")}>
            <option value="">{t("All sources", "সব সোর্স")}</option>
            {ORDER_SOURCES.map((s) => (
              <option key={s} value={s}>
                {SOURCE_LABEL[s]}
              </option>
            ))}
          </select>
          <label className="text-xs font-semibold text-muted-foreground lg:flex lg:items-center lg:gap-1.5">
            {t("From", "শুরু")}
            <input type="date" name="from" defaultValue={filters.from} max={today} className={cn(inputClass, "mt-1 lg:mt-0 lg:w-auto")} />
          </label>
          <label className="text-xs font-semibold text-muted-foreground lg:flex lg:items-center lg:gap-1.5">
            {t("To", "শেষ")}
            <input type="date" name="to" defaultValue={filters.to} max={today} className={cn(inputClass, "mt-1 lg:mt-0 lg:w-auto")} />
          </label>
        </FilterToggle>
        <button className="col-span-2 h-10 rounded-lg bg-ocean px-5 text-sm font-semibold text-white hover:bg-ocean-deep lg:h-9">{t("Search", "খুঁজুন")}</button>
        {hasFilters && (
          <Link
            href={filters.status ? `/admin/orders?status=${filters.status}` : "/admin/orders"}
            className="col-span-2 text-center text-sm font-semibold text-ocean hover:underline lg:px-1"
          >
            {t("Clear filters", "ফিল্টার মুছুন")}
          </Link>
        )}
      </Form>
      <div className="-mx-3 mt-3 flex items-center gap-1.5 overflow-x-auto border-t px-3 pt-3 text-sm [scrollbar-width:none]">
        <span className="shrink-0 font-bangla text-xs text-muted-foreground">{t("Date", "তারিখ")}:</span>
        {presets.map((p) => {
          const active = filters.from === p.from && filters.to === p.to;
          return (
            <Link
              key={p.label}
              href={href({ from: p.from, to: p.to, page: 1 })}
              className={cn(
                "shrink-0 rounded-full px-3 py-1 font-bangla font-semibold ring-1",
                active ? "bg-ocean text-white ring-ocean" : "bg-white ring-border hover:ring-ocean/50",
              )}
            >
              {p.label}
            </Link>
          );
        })}
      </div>
    </div>
  );
}
