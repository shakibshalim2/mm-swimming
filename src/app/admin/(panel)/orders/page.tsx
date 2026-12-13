import type { Metadata } from "next";
import Link from "next/link";
import { Download, Plus } from "lucide-react";
import { AutoRefresh } from "@/components/admin/auto-refresh";
import { OrderFilterBar, StatusTabs } from "@/components/admin/orders-filters";
import { OrdersTable } from "@/components/admin/orders-table";
import { PageHeader } from "@/components/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { riskByPhone } from "@/lib/customers";
import { prisma } from "@/lib/db";
import {
  orderFilterQuery,
  orderWhere,
  parseOrderFilters,
  type OrderFilters,
} from "@/lib/orders";
import { steadfastReady } from "@/lib/integrations";
import { hasPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Orders" };

const PAGE_SIZE = 30;

export default async function OrdersPage(props: PageProps<"/admin/orders">) {
  const [admin, lang] = await Promise.all([requirePermissionPage("orders"), getAdminLang()]);
  const t = makeT(lang);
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
    include: { _count: { select: { items: true } }, items: { select: { productName: true }, take: 1, orderBy: { id: "asc" } } },
  });
  const risks = await riskByPhone(orders.map((o) => o.phone));
  const countBy = Object.fromEntries(counts.map((c) => [c.status, c._count]));
  const allCount = counts.reduce((n, c) => n + c._count, 0);

  const href = (change: Partial<OrderFilters> & { page?: number }) => {
    const qs = orderFilterQuery({ ...filters, page, ...change });
    return qs ? `/admin/orders?${qs}` : "/admin/orders";
  };
  const exportQs = orderFilterQuery(filters);


  return (
    <>
      <PageHeader
        title={t("Orders", "অর্ডার")}
        description={t(`${total} orders`, `${total} টি অর্ডার`)}
        actions={
          <>
            <AutoRefresh />
            <a
              href={`/admin/orders/export${exportQs ? `?${exportQs}` : ""}`}
              className={cn(buttonVariants({ variant: "outline" }), "h-9")}
            >
              <Download /> {t("Export CSV", "CSV নামান")}
            </a>
            <Link href="/admin/orders/new" className={cn(buttonVariants(), "h-9")}>
              <Plus /> {t("New order", "নতুন অর্ডার")}
            </Link>
          </>
        }
      />

      <StatusTabs filters={filters} href={href} countBy={countBy} allCount={allCount} t={t} />
      <OrderFilterBar filters={filters} href={href} t={t} />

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
          consignmentId: o.consignmentId,
          address: [o.address, o.areaName, o.zoneName, o.cityName].filter(Boolean).join(", "),
          items: (o.items[0]?.productName ?? "—") + (o._count.items > 1 ? t(` +${o._count.items - 1} more`, ` +আরও ${o._count.items - 1}টি`) : ""),
          risk: risks.get(o.phone) ?? { level: "new", score: null },
          paymentMethod: o.paymentMethod,
          bkashTrxId: o.bkashTrxId,
          paymentStatus: o.paymentStatus,
          paidAmount: o.paidAmount,
        }))}
      />

      {pageCount > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted-foreground">{t(`Page ${page} of ${pageCount}`, `পেজ ${page} / ${pageCount}`)}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={href({ page: page - 1 })} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">
                {t("Previous", "আগের")}
              </Link>
            )}
            {page < pageCount && (
              <Link href={href({ page: page + 1 })} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">
                {t("Next", "পরের")}
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
