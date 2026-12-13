import type { Metadata } from "next";
import Link from "next/link";
import { CheckoutDrafts } from "@/components/admin/checkout-drafts";
import { PageHeader } from "@/components/admin/ui";
import { site } from "@/config/site";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Incomplete checkouts" };

const TABS = {
  OPEN: { en: "To contact", bn: "যোগাযোগ বাকি" },
  CONTACTED: { en: "Contacted", bn: "কথা হয়েছে" },
  ORDERED: { en: "Became orders", bn: "অর্ডার হয়েছে" },
  DISMISSED: { en: "Not needed", bn: "দরকার নেই" },
} as const;
type Tab = keyof typeof TABS;

/** Checkouts with a phone number but no order: a second chance to make the sale. */
export default async function CheckoutsPage(props: { searchParams: Promise<{ s?: string }> }) {
  const [, lang] = await Promise.all([requirePermissionPage("orders"), getAdminLang()]);
  const t = makeT(lang);
  const asked = (await props.searchParams).s;
  const tab: Tab = asked && asked in TABS ? (asked as Tab) : "OPEN";
  const [rows, counts] = await Promise.all([
    prisma.checkoutDraft.findMany({ where: { status: tab }, orderBy: { updatedAt: "desc" }, take: 200 }),
    prisma.checkoutDraft.groupBy({ by: ["status"], _count: true }),
  ]);
  const countOf = (s: Tab) => counts.find((c) => c.status === s)?._count ?? 0;

  return (
    <>
      <PageHeader
        title={t("Incomplete checkouts", "অসম্পূর্ণ চেকআউট")}
        description={t("People who typed their phone number at checkout but did not finish the order.", "যারা চেকআউটে মোবাইল নম্বর দিয়েছেন কিন্তু অর্ডার শেষ করেননি।")}
      />
      <nav className="mb-4 flex gap-2 overflow-x-auto [scrollbar-width:none]" aria-label={t("Filter", "ফিল্টার")}>
        {(Object.keys(TABS) as Tab[]).map((k) => (
          <Link
            key={k}
            href={k === "OPEN" ? "/admin/checkouts" : `/admin/checkouts?s=${k}`}
            aria-current={tab === k ? "page" : undefined}
            className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold", tab === k ? "bg-ocean text-white" : "bg-card ring-1 ring-border hover:ring-ocean/40")}
          >
            {TABS[k][lang]} <span className="opacity-70">({countOf(k)})</span>
          </Link>
        ))}
      </nav>
      <CheckoutDrafts
        company={site.shortName}
        rows={rows.map((r) => ({
          id: r.id,
          phone: r.phone,
          name: r.name,
          location: r.location,
          items: Array.isArray(r.items) ? (r.items as { name: string; quantity: number; price: number }[]) : [],
          total: r.total,
          status: r.status,
          note: r.note ?? "",
          orderNumber: r.orderNumber,
          updated: formatDateTime(r.updatedAt),
        }))}
      />
    </>
  );
}
