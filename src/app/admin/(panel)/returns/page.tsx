import type { Metadata } from "next";
import Link from "next/link";
import { ReturnsList } from "@/components/admin/returns-list";
import { PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime, formatPrice, isPast } from "@/lib/format";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Returns & refunds" };

const TABS = {
  due: { en: "Refund due", bn: "টাকা ফেরত বাকি" },
  paid: { en: "Refunded", bn: "ফেরত দেওয়া" },
  all: { en: "All returns", bn: "সব ফেরত" },
} as const;
type Tab = keyof typeof TABS;
const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

/** Goods that came back and money owed to customers; what is still owed comes first. */
export default async function ReturnsPage(props: { searchParams: Promise<{ tab?: string }> }) {
  const [, lang] = await Promise.all([requirePermissionPage("orders"), getAdminLang()]);
  const t = makeT(lang);
  const asked = (await props.searchParams).tab;
  const tab: Tab = asked && asked in TABS ? (asked as Tab) : "due";

  const [rows, dueSum, counts] = await Promise.all([
    prisma.orderReturn.findMany({
      where: tab === "due" ? { refundStatus: "DUE" } : tab === "paid" ? { refundStatus: "PAID" } : {},
      orderBy: tab === "due" ? { refundDueAt: "asc" } : { createdAt: "desc" },
      take: 200,
      include: { order: { select: { orderNumber: true, customerName: true, phone: true } }, items: { include: { orderItem: { select: { productName: true } } } } },
    }),
    prisma.orderReturn.aggregate({ where: { refundStatus: "DUE" }, _sum: { refundAmount: true } }),
    prisma.orderReturn.groupBy({ by: ["refundStatus"], _count: true }),
  ]);
  const countOf = (k: Tab) => counts.filter((c) => k === "all" || c.refundStatus === (k === "due" ? "DUE" : "PAID")).reduce((n, c) => n + c._count, 0);

  return (
    <>
      <PageHeader
        title={t("Returns & refunds", "ফেরত ও Refund")}
        description={t(`Still to pay back: ${formatPrice(dueSum._sum.refundAmount ?? 0)}`, `এখনো ফেরত দিতে হবে: ${formatPrice(dueSum._sum.refundAmount ?? 0)}`)}
      />
      <nav className="mb-4 flex gap-2 overflow-x-auto [scrollbar-width:none]" aria-label={t("Filter", "ফিল্টার")}>
        {(Object.keys(TABS) as Tab[]).map((k) => (
          <Link
            key={k}
            href={k === "due" ? "/admin/returns" : `/admin/returns?tab=${k}`}
            aria-current={tab === k ? "page" : undefined}
            className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold", tab === k ? "bg-ocean text-white" : "bg-card ring-1 ring-border hover:ring-ocean/40")}
          >
            {TABS[k][lang]} <span className="opacity-70">({countOf(k)})</span>
          </Link>
        ))}
      </nav>
      <ReturnsList
        canPay
        rows={rows.map((r) => ({
          id: r.id,
          reference: r.reference,
          orderId: r.orderId,
          orderNumber: r.order.orderNumber,
          customer: r.order.customerName,
          phone: r.order.phone,
          reason: r.reason,
          items: r.items.map((i) => `${i.orderItem.productName.split("|")[0].trim()} × ${i.quantity}${i.restocked ? "" : t(" (damaged)", " (নষ্ট)")}`).join(", "),
          refundAmount: r.refundAmount,
          refundStatus: r.refundStatus,
          due: r.refundDueAt ? day.format(r.refundDueAt) : null,
          overdue: r.refundStatus === "DUE" && isPast(r.refundDueAt),
          paidInfo: r.refundedAt ? `${formatDateTime(r.refundedAt)} · ${[r.refundMethod, r.refundRef].filter(Boolean).join(" · ")}` : null,
          createdAt: formatDateTime(r.createdAt),
        }))}
      />
    </>
  );
}
