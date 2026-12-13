import type { Metadata } from "next";
import Link from "next/link";
import { ChartPie, ChevronRight, ClipboardList, Inbox, Package, PackagePlus, Plus, Truck, Wallet } from "lucide-react";
import { Card, ORDER_STATUSES, PageHeader, STATUS_LABEL, StatusBadge } from "@/components/admin/ui";
import { getAdminLang } from "@/lib/admin-lang";
import { makeT } from "@/lib/admin-i18n";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime, formatPrice } from "@/lib/format";
import { greeting } from "@/lib/overview/range";
import { hasPermission, type Permission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Dashboard" };

/** Start of today in Bangladesh time (UTC+6) */
function startOfTodayDhaka() {
  const now = new Date();
  const dhaka = new Date(now.getTime() + 6 * 3600_000);
  dhaka.setUTCHours(0, 0, 0, 0);
  return new Date(dhaka.getTime() - 6 * 3600_000);
}

const BAR: Record<(typeof ORDER_STATUSES)[number], string> = {
  PENDING: "bg-amber-400",
  CONFIRMED: "bg-sky-500",
  PROCESSING: "bg-indigo-500",
  SHIPPED: "bg-violet-500",
  DELIVERED: "bg-emerald-500",
  RETURNED: "bg-orange-500",
  CANCELLED: "bg-rose-500",
};

export default async function DashboardPage() {
  const [admin, lang] = await Promise.all([requirePermissionPage("dashboard"), getAdminLang()]);
  const t = makeT(lang);
  const today = startOfTodayDhaka();
  const monthStart = new Date(today);
  monthStart.setUTCDate(monthStart.getUTCDate() - 29);

  const [byStatus, todayAgg, monthAgg, productCount, hiddenCount, awaitingCourier, recent, newInquiries] = await Promise.all([
    prisma.order.groupBy({ by: ["status"], _count: true }),
    prisma.order.aggregate({ where: { createdAt: { gte: today }, status: { notIn: ["CANCELLED", "RETURNED"] } }, _count: true, _sum: { total: true } }),
    prisma.order.aggregate({ where: { createdAt: { gte: monthStart }, status: { notIn: ["CANCELLED", "RETURNED"] } }, _count: true, _sum: { total: true } }),
    prisma.product.count({ where: { isActive: true } }),
    prisma.product.count({ where: { isActive: false } }),
    prisma.order.count({ where: { status: "CONFIRMED", consignmentId: null } }),
    prisma.order.findMany({ orderBy: { createdAt: "desc" }, take: 8 }),
    prisma.inquiry.count({ where: { status: "NEW" } }),
  ]);
  const count = Object.fromEntries(byStatus.map((s) => [s.status, s._count])) as Record<string, number>;
  const allOrders = byStatus.reduce((n, s) => n + s._count, 0);
  const can = (p: Permission) => hasPermission(admin, p);

  const stats = [
    { label: t("Today's orders", "আজকের অর্ডার"), value: String(todayAgg._count), sub: formatPrice(todayAgg._sum.total ?? 0), icon: ClipboardList, tone: "bg-sky-50 text-sky-700" },
    { label: t("Sales, last 30 days", "গত ৩০ দিনের বিক্রি"), value: formatPrice(monthAgg._sum.total ?? 0), sub: t(`${monthAgg._count} orders`, `${monthAgg._count} টি অর্ডার`), icon: Wallet, tone: "bg-emerald-50 text-emerald-700" },
    { label: t("Waiting for courier", "কুরিয়ারে পাঠানো বাকি"), value: String(awaitingCourier), sub: t("Confirmed, not sent yet", "Confirmed, এখনো পাঠানো হয়নি"), icon: Truck, tone: "bg-amber-50 text-amber-700" },
    { label: t("Live products", "চালু প্রোডাক্ট"), value: String(productCount), sub: t(`${hiddenCount} hidden`, `${hiddenCount} টি লুকানো`), icon: Package, tone: "bg-violet-50 text-violet-700" },
  ];

  const actions = [
    { href: "/admin/orders/new", label: t("New order", "নতুন অর্ডার"), icon: Plus, show: can("orders") },
    { href: "/admin/products/new", label: t("Add product", "প্রোডাক্ট যোগ"), icon: PackagePlus, show: can("products") },
    { href: "/admin/overview", label: t("Order overview", "অর্ডার ওভারভিউ"), icon: ChartPie, show: true },
    { href: "/admin/inquiries", label: newInquiries ? t(`${newInquiries} new requests`, `${newInquiries} টি নতুন রিকোয়েস্ট`) : t("Quotations", "কোটেশন"), icon: Inbox, show: can("inquiries") },
  ].filter((a) => a.show);

  return (
    <>
      <PageHeader title={t("Dashboard", "ড্যাশবোর্ড")} description={t("Your shop at a glance", "এক নজরে আপনার দোকানের অবস্থা")} />

      <section className="bg-water relative isolate mb-5 overflow-hidden rounded-3xl p-5 text-white md:p-7">
        <div className="caustics" aria-hidden="true" />
        <div className="relative">
          <p className="font-display text-2xl font-bold md:text-3xl">
            {greeting(lang)}, {admin.name}!
          </p>
          <p className="mt-1 font-bangla text-white/90">
            {t(
              `${todayAgg._count} orders so far today${awaitingCourier ? `, ${awaitingCourier} waiting for the courier` : ""}.`,
              `আজ এ পর্যন্ত ${todayAgg._count} টি অর্ডার এসেছে${awaitingCourier ? `, ${awaitingCourier} টি কুরিয়ারে পাঠানো বাকি` : ""}।`,
            )}
          </p>
          <ul className="mt-5 grid grid-cols-2 gap-2 sm:grid-cols-4 lg:max-w-3xl">
            {actions.map((a) => (
              <li key={a.href}>
                <Link
                  href={a.href}
                  className="flex h-full items-center gap-2.5 rounded-2xl bg-white/15 px-3 py-3 font-bangla text-sm font-semibold backdrop-blur-sm transition-colors hover:bg-white/25"
                >
                  <span className="grid size-8 shrink-0 place-items-center rounded-xl bg-white text-ocean">
                    <a.icon className="size-4" />
                  </span>
                  {a.label}
                </Link>
              </li>
            ))}
          </ul>
        </div>
      </section>

      <div className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
        {stats.map((s) => (
          <Card key={s.label} className="p-4 md:p-5">
            <div className="flex items-start justify-between gap-2">
              <p className="font-bangla text-sm font-semibold text-muted-foreground">{s.label}</p>
              <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", s.tone)}>
                <s.icon className="size-[18px]" />
              </span>
            </div>
            <p className="font-display mt-2 text-2xl font-bold break-words text-ocean-deep md:text-3xl">{s.value}</p>
            <p className="font-bangla text-xs text-muted-foreground md:text-sm">{s.sub}</p>
          </Card>
        ))}
      </div>

      <div className="mt-5 grid gap-5 md:mt-6 md:gap-6 xl:grid-cols-[1fr_2fr]">
        <Card className="p-4 md:p-5">
          <div className="mb-3 flex items-baseline justify-between">
            <h2 className="font-bold text-ocean-deep">{t("Orders by status", "স্ট্যাটাস অনুযায়ী অর্ডার")}</h2>
            <span className="text-sm text-muted-foreground">{t("Total", "মোট")} {allOrders}</span>
          </div>
          <div className="mb-4 flex h-2.5 overflow-hidden rounded-full bg-muted" aria-hidden="true">
            {ORDER_STATUSES.map((s) => (
              <span key={s} className={BAR[s]} style={{ width: `${allOrders ? ((count[s] ?? 0) / allOrders) * 100 : 0}%` }} title={STATUS_LABEL[s]} />
            ))}
          </div>
          <ul className="space-y-1">
            {ORDER_STATUSES.map((s) => (
              <li key={s}>
                <Link href={`/admin/orders?status=${s}`} className="flex items-center justify-between rounded-lg px-2 py-2 hover:bg-muted">
                  <StatusBadge status={s} />
                  <span className="flex items-center gap-1 font-bold">
                    {count[s] ?? 0} <ChevronRight className="size-4 text-muted-foreground" />
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        </Card>

        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b px-4 py-4 md:px-5">
            <h2 className="font-bold text-ocean-deep">{t("Recent orders", "সাম্প্রতিক অর্ডার")}</h2>
            <Link href="/admin/orders" className="text-sm font-semibold text-ocean hover:underline">
              {t("See all", "সব দেখুন")}
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="p-5 font-bangla text-sm text-muted-foreground">{t("No orders yet.", "এখনো কোনো অর্ডার নেই।")}</p>
          ) : (
            <ul className="divide-y">
              {recent.map((o) => (
                <li key={o.id}>
                  <Link href={`/admin/orders/${o.id}`} className="grid grid-cols-[1fr_auto] items-center gap-x-4 gap-y-1 px-4 py-3 hover:bg-muted/60 md:grid-cols-[8rem_1fr_auto_auto_9rem] md:px-5">
                    <span className="font-bold text-ocean-deep">{o.orderNumber}</span>
                    <span className="text-right text-sm font-semibold md:order-3">{formatPrice(o.total)}</span>
                    <span className="min-w-0 truncate text-sm md:order-2">
                      {o.customerName} · {o.phone}
                    </span>
                    <span className="justify-self-end md:order-4">
                      <StatusBadge status={o.status} />
                    </span>
                    <span className="col-span-2 text-xs text-muted-foreground md:order-5 md:col-span-1 md:text-right">{formatDateTime(o.createdAt)}</span>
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
