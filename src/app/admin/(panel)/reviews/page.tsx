import type { Metadata } from "next";
import Link from "next/link";
import { Star } from "lucide-react";
import { ReviewCard, type AdminReview } from "@/components/admin/reviews/review-card";
import { Card, PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Reviews" };

const TABS = {
  PENDING: { en: "Waiting", bn: "অপেক্ষমাণ" },
  APPROVED: { en: "Approved", bn: "অনুমোদিত" },
  HIDDEN: { en: "Hidden", bn: "লুকানো" },
} as const;
type Tab = keyof typeof TABS;

/** Customer product reviews: approve before they show on the website, reply, hide or delete. */
export default async function ReviewsPage(props: { searchParams: Promise<{ s?: string }> }) {
  const [admin, lang] = await Promise.all([requirePermissionPage("reviews"), getAdminLang()]);
  const t = makeT(lang);
  const sp = await props.searchParams;
  const tab: Tab = sp.s && sp.s in TABS ? (sp.s as Tab) : "PENDING";

  const [counts, rows, avg] = await Promise.all([
    prisma.productReview.groupBy({ by: ["status"], _count: true }),
    prisma.productReview.findMany({
      where: { status: tab },
      orderBy: { createdAt: "desc" },
      take: 100,
      select: {
        id: true,
        status: true,
        rating: true,
        text: true,
        reply: true,
        createdAt: true,
        customer: { select: { name: true, phone: true } },
        product: { select: { name: true, slug: true, images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 } } },
        orderItem: { select: { order: { select: { orderNumber: true } } } },
      },
    }),
    prisma.productReview.aggregate({ where: { status: "APPROVED" }, _avg: { rating: true } }),
  ]);
  const countOf = (s: Tab) => counts.find((c) => c.status === s)?._count ?? 0;
  const items: AdminReview[] = rows.map((r) => ({
    id: r.id,
    status: r.status,
    rating: r.rating,
    text: r.text,
    reply: r.reply,
    date: formatDateTime(r.createdAt),
    customer: r.customer.name,
    phone: r.customer.phone,
    product: r.product.name.split("|")[0].trim(),
    productSlug: r.product.slug,
    image: r.product.images[0]?.url ?? null,
    orderNumber: r.orderItem.order.orderNumber,
  }));

  return (
    <>
      <PageHeader
        title={t("Reviews", "রিভিউ")}
        description={t(
          "Customers with a delivered order review from their account. Once approved, stars show on the product page and in Google.",
          "ডেলিভারি পাওয়া কাস্টমাররা অ্যাকাউন্ট থেকে রিভিউ দেন। অনুমোদন দিলে প্রোডাক্ট পেজে ও Google-এ স্টার দেখাবে।",
        )}
        actions={
          avg._avg.rating ? (
            <span className="inline-flex items-center gap-1.5 rounded-full bg-card px-3 py-1.5 text-sm font-semibold ring-1 ring-border">
              <Star className="size-4 fill-amber-400 text-amber-400" /> {t("Average", "গড়")} {avg._avg.rating.toFixed(1)} / {t("5", "৫")}
            </span>
          ) : null
        }
      />
      <nav className="mb-4 flex gap-2 overflow-x-auto [scrollbar-width:none]" aria-label={t("Review status", "রিভিউয়ের অবস্থা")}>
        {(Object.keys(TABS) as Tab[]).map((k) => (
          <Link
            key={k}
            href={k === "PENDING" ? "/admin/reviews" : `/admin/reviews?s=${k}`}
            aria-current={tab === k ? "page" : undefined}
            className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold", tab === k ? "bg-ocean text-white" : "bg-card ring-1 ring-border hover:ring-ocean/40")}
          >
            {TABS[k][lang]} <span className="opacity-70">({countOf(k)})</span>
          </Link>
        ))}
      </nav>
      {items.length === 0 ? (
        <Card className="p-10 text-center font-bangla text-muted-foreground">
          {tab === "PENDING"
            ? t("No new reviews. When an order is delivered the customer is asked for a review by SMS.", "নতুন কোনো রিভিউ নেই। অর্ডার ডেলিভারি হলে কাস্টমারকে SMS-এ রিভিউ দিতে বলা হয়।")
            : t("No reviews here.", "এখানে কোনো রিভিউ নেই।")}
        </Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {items.map((r) => (
            <li key={r.id}>
              <ReviewCard r={r} canDelete={hasPermission(admin, "delete")} />
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
