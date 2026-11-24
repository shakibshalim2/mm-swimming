import type { Metadata } from "next";
import Link from "next/link";
import { ClipboardList, Inbox, Package, Plus, Truck, Wallet } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Card, ORDER_STATUSES, PageHeader, StatusBadge } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { formatDateTime, formatPrice } from "@/lib/format";

export const metadata: Metadata = { title: "Dashboard" };

/** Start of today in Bangladesh time (UTC+6) */
function startOfTodayDhaka() {
  const now = new Date();
  const dhaka = new Date(now.getTime() + 6 * 3600_000);
  dhaka.setUTCHours(0, 0, 0, 0);
  return new Date(dhaka.getTime() - 6 * 3600_000);
}

export default async function DashboardPage() {
  const admin = await requirePermissionPage("dashboard");
  const today = startOfTodayDhaka();
  const monthStart = new Date(today);
  monthStart.setUTCDate(monthStart.getUTCDate() - 29);

  const [byStatus, todayAgg, monthAgg, productCount, hiddenCount, awaitingCourier, recent, newInquiries] = await Promise.all([
    prisma.order.groupBy({ by: ["status"], _count: true }),
    prisma.order.aggregate({
      where: { createdAt: { gte: today }, status: { notIn: ["CANCELLED", "RETURNED"] } },
      _count: true,
      _sum: { total: true },
    }),
    prisma.order.aggregate({
      where: { createdAt: { gte: monthStart }, status: { notIn: ["CANCELLED", "RETURNED"] } },
      _count: true,
      _sum: { total: true },
    }),
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({ where: { isActive: false } }),
    prisma.order.count({ where: { status: "CONFIRMED", consignmentId: null } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.inquiry.count({ where: { status: "NEW" } }),
  ]);
  const count = Object.fromEntries(byStatus.map((s) => [s.status, s._count]));

  const stats = [
    { label: "আজকের অর্ডার", value: String(todayAgg._count), sub: formatPrice(todayAgg._sum.total ?? 0), icon: ClipboardList },
    { label: "গত ৩০ দিন", value: formatPrice(monthAgg._sum.total ?? 0), sub: `${monthAgg._count} orders`, icon: Wallet },
    { label: "কুরিয়ারে পাঠানো বাকি", value: String(awaitingCourier), sub: "Confirmed, not sent", icon: Truck },
    { label: "Active products", value: String(productCount), sub: `${hiddenCount} hidden`, icon: Package },
  ];

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="এক নজরে আপনার দোকানের অবস্থা"
        actions={
          hasPermission(admin, "orders") && (
            <Link href="/admin/orders/new" className={cn(buttonVariants(), "h-9")}>
              <Plus /> New order
            </Link>
          )
        }
      />

      {newInquiries > 0 && hasPermission(admin, "inquiries") && (
        <Link
          href="/admin/inquiries"
          className="mb-4 flex items-center gap-3 rounded-lg border border-amber-200 bg-amber-50 p-4 text-amber-900 hover:bg-amber-100"
        >
          <Inbox className="size-5 shrink-0" />
          <span className="font-bangla font-semibold">{newInquiries} টি নতুন সার্ভিস/কোটেশন রিকোয়েস্ট এসেছে। দেখুন →</span>
        </Link>
      )}

      <div className="grid grid-cols-2 gap-3 sm:gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-3.5 sm:p-5">
            <div className="flex items-start justify-between">
              <p className="font-bangla text-sm font-semibold text-muted-foreground">{s.label}</p>
              <s.icon className="size-5 shrink-0 text-ocean" />
            </div>
            <p className="mt-2 text-xl font-extrabold break-words text-ocean-deep sm:text-2xl">{s.value}</p>
            <p className="text-xs text-muted-foreground">{s.sub}</p>
          </Card>
        ))}
      </div>

      <div className="mt-6 grid gap-6 xl:grid-cols-[1fr_2fr]">
        <Card className="p-5">
          <h2 className="mb-4 font-bold text-ocean-deep">Orders by status</h2>
          <ul className="space-y-2">
            {ORDER_STATUSES.map((s) => (
              <li key={s}>
                <Link
                  href={`/admin/orders?status=${s}`}
                  className="flex items-center justify-between rounded-md px-2 py-1.5 hover:bg-muted"
                >
                  <StatusBadge status={s} />
                  <span className="font-bold">{count[s] ?? 0}</span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b p-5">
            <h2 className="font-bold text-ocean-deep">Recent orders</h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-ocean hover:underline">View all</Link>
          </div>
          {recent.length === 0 ? (
            <p className="p-5 text-sm text-muted-foreground">এখনো কোনো অর্ডার নেই।</p>
          ) : (
            <ul className="divide-y">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="flex flex-wrap items-center gap-x-4 gap-y-1 px-5 py-3 hover:bg-muted/60">
                    <span className="mr-auto font-bold sm:mr-0">{o.orderNumber}</span>
                    <span className="order-last w-full min-w-0 truncate text-sm sm:order-none sm:w-auto sm:flex-1">{o.customerName} · {o.phone}</span>
                    <span className="text-sm font-semibold">{formatPrice(o.total)}</span>
                    <StatusBadge status={o.status} />
                    <span className="order-last w-full text-xs text-muted-foreground sm:order-none sm:w-auto">{formatDateTime(o.createdAt)}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
