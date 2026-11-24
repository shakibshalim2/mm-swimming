import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Download, Plus, Search } from "lucide-react";
import { OrdersTable } from "@/components/admin/orders-table";
import {
  Card,
  ORDER_SOURCES,
  ORDER_STATUSES,
  PageHeader,
  SOURCE_LABEL,
  STATUS_LABEL,
  inputClass,
} from "@/components/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import {
  dhakaDaysAgo,
  orderFilterQuery,
  orderWhere,
  parseOrderFilters,
  type OrderFilters,
} from "@/lib/orders";
import { steadfastReady } from "@/lib/integrations";
import { hasPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Orders" };

const PAGE_SIZE = 30;

export default async function OrdersPage(props: PageProps<"/admin/orders">) {
  const admin = await requirePermissionPage("orders");
  const sp = await props.searchParams;
  const filters = parseOrderFilters(sp);
  const rawPage = Array.isArray(sp.page) ? sp.page[0] : sp.page;
  const requestedPage = Math.max(1, Number.parseInt(rawPage ?? "1", 10) || 1);

  const where = orderWhere(filters);
  const [total, counts] = await Promise.all([
    prisma.order.count({ where }),
    // Status tabs show counts for the other filters (date, search…)
    prisma.order.groupBy({ by: ["status"], where: orderWhere(filters, { withStatus: false }), _count: true }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const orders = await prisma.order.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
    include: { _count: { select: { items: true } } },
  });
  const countBy = Object.fromEntries(counts.map((c) => [c.status, c._count]));
  const allCount = counts.reduce((n, c) => n + c._count, 0);

  const href = (change: Partial<OrderFilters> & { page?: number }) => {
    const qs = orderFilterQuery({ ...filters, page, ...change });
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };
  const exportQs = orderFilterQuery(filters);
  const hasFilters = !!(filters.q || filters.courier || filters.source || filters.from || filters.to);

  const today = dhakaDaysAgo(0);
  const presets = [
    { label: "আজ", from: today, to: today },
    { label: "গতকাল", from: dhakaDaysAgo(1), to: dhakaDaysAgo(1) },
    { label: "৭ দিন", from: dhakaDaysAgo(6), to: today },
    { label: "৩০ দিন", from: dhakaDaysAgo(29), to: today },
  ];

  return (
    <>
      <PageHeader
        title="Orders"
        description={`${total} টি অর্ডার`}
        actions={
          <>
            <a
              href={`/admin/orders/export${exportQs ? `?${exportQs}` : ""}`}
              className={cn(buttonVariants({ variant: "outline" }), "h-9")}
            >
              <Download /> Export CSV
            </a>
            <Link href="/admin/orders/new" className={cn(buttonVariants(), "h-9")}>
              <Plus /> New order
            </Link>
          </>
        }
      />

      <div className="-mx-4 mb-4 overflow-x-auto px-4 md:mx-0 md:px-0">
        <div className="flex w-max gap-1 rounded-lg border bg-card p-1">
          <Link
            href={href({ status: undefined, page: 1 })}
            className={cn("rounded-md px-3 py-1.5 text-sm font-semibold", !filters.status ? "bg-ocean text-white" : "hover:bg-muted")}
          >
            All <span className="opacity-70">({allCount})</span>
          </Link>
          {ORDER_STATUSES.map((s) => (
            <Link
              key={s}
              href={href({ status: s, page: 1 })}
              className={cn(
                "rounded-md px-3 py-1.5 text-sm font-semibold whitespace-nowrap",
                filters.status === s ? "bg-ocean text-white" : "hover:bg-muted",
              )}
            >
              {STATUS_LABEL[s]} <span className="opacity-70">({countBy[s] ?? 0})</span>
            </Link>
          ))}
        </div>
      </div>

      <Card className="mb-4 space-y-3 p-3">
        <Form action="/admin/orders" className="grid grid-cols-2 gap-2 sm:flex sm:flex-wrap sm:items-end">
          {filters.status && <input type="hidden" name="status" value={filters.status} />}
          <div className="relative col-span-2 sm:min-w-56 sm:flex-1">
            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <input
              name="q"
              defaultValue={filters.q}
              maxLength={100}
              placeholder="Order no, phone, name, tracking code…"
              aria-label="Search orders"
              className={cn(inputClass, "pl-9")}
            />
          </div>
          <select name="courier" defaultValue={filters.courier ?? ""} aria-label="Courier" className={cn(inputClass, "sm:w-auto")}>
            <option value="">All courier</option>
            <option value="not-sent">Not sent to courier</option>
            <option value="sent">Sent to courier</option>
          </select>
          <select name="source" defaultValue={filters.source ?? ""} aria-label="Order source" className={cn(inputClass, "sm:w-auto")}>
            <option value="">All sources</option>
            {ORDER_SOURCES.map((s) => (
              <option key={s} value={s}>{SOURCE_LABEL[s]}</option>
            ))}
          </select>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground sm:flex-row sm:items-center">
            From
            <input type="date" name="from" defaultValue={filters.from} max={today} className={cn(inputClass, "sm:w-auto")} />
          </label>
          <label className="flex flex-col gap-1 text-xs font-semibold text-muted-foreground sm:flex-row sm:items-center">
            To
            <input type="date" name="to" defaultValue={filters.to} max={today} className={cn(inputClass, "sm:w-auto")} />
          </label>
          <button className="col-span-2 h-10 rounded-md bg-ocean px-4 text-sm font-semibold text-white hover:bg-ocean-deep sm:h-9">Filter</button>
          {hasFilters && (
            <Link href={filters.status ? `/admin/orders?status=${filters.status}` : "/admin/orders"} className="col-span-2 self-center text-center text-sm font-semibold text-ocean hover:underline">
              Clear
            </Link>
          )}
        </Form>
        <div className="flex flex-wrap items-center gap-1.5 text-sm">
          <span className="font-bangla text-xs text-muted-foreground">তারিখ:</span>
          {presets.map((p) => {
            const active = filters.from === p.from && filters.to === p.to;
            return (
              <Link
                key={p.label}
                href={href({ from: p.from, to: p.to, page: 1 })}
                className={cn(
                  "rounded-full border px-3 py-0.5 font-bangla font-semibold",
                  active ? "border-ocean bg-ocean text-white" : "bg-card hover:border-ocean",
                )}
              >
                {p.label}
              </Link>
            );
          })}
        </div>
      </Card>

      <OrdersTable
        steadfastReady={await steadfastReady()}
        canDelete={hasPermission(admin, "delete")}
        orders={orders.map((o) => ({
          id: o.id,
          orderNumber: o.orderNumber,
          customerName: o.customerName,
          phone: o.phone,
          location: [o.zoneName, o.cityName].join(", "),
          total: o.total,
          itemCount: o._count.items,
          status: o.status,
          source: o.source,
          courier: o.courier,
          trackingCode: o.trackingCode,
          courierStatus: o.courierStatus,
          courierError: o.courierError,
          createdAt: o.createdAt.toISOString(),
        }))}
      />

      {pageCount > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted-foreground">Page {page} of {pageCount}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={href({ page: page - 1 })} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">
                Previous
              </Link>
            )}
            {page < pageCount && (
              <Link href={href({ page: page + 1 })} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">
                Next
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
