import type { Metadata } from "next";
import Link from "next/link";
import { AdSpendList } from "@/components/admin/ads/ad-spend-list";
import { PageHeader } from "@/components/admin/ui";
import { autoSyncAdSpend } from "@/lib/ad-spend";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAdsConfig } from "@/lib/meta-ads";
import { daysAgo, dhakaDateInput } from "@/lib/overview/range";
import { hasPermission } from "@/lib/permissions";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Ad Spends" };

const PAGE = 60;

/** Daily advertising cost (taka): synced from Meta, plus anything added by hand. Used by Profit & Loss. */
export default async function AdSpendsPage(props: { searchParams: Promise<{ page?: string }> }) {
  const [admin, lang] = await Promise.all([requirePermissionPage("ads"), getAdminLang()]);
  const t = makeT(lang);
  const metaConnected = !!(await getAdsConfig());
  if (metaConnected) await autoSyncAdSpend();

  const page = Math.max(1, Number.parseInt((await props.searchParams).page ?? "1", 10) || 1);
  const today = dhakaDateInput(new Date());
  const monthStart = `${today.slice(0, 8)}01`;
  const weekStart = dhakaDateInput(daysAgo(6));
  const [rows, total, month, week] = await Promise.all([
    prisma.adSpend.findMany({ orderBy: [{ day: "desc" }, { id: "desc" }], skip: (page - 1) * PAGE, take: PAGE }),
    prisma.adSpend.count(),
    prisma.adSpend.aggregate({ where: { day: { gte: monthStart } }, _sum: { amount: true } }),
    prisma.adSpend.aggregate({ where: { day: { gte: weekStart } }, _sum: { amount: true } }),
  ]);
  const tk = (n: number | null) => `৳ ${Math.round(n ?? 0).toLocaleString("en-IN")}`;

  return (
    <div className="space-y-5">
      <PageHeader title={t("Ad Spends", "বিজ্ঞাপন খরচ")} description={t("Daily advertising cost in taka. Profit & Loss uses these numbers.", "প্রতিদিনের বিজ্ঞাপন খরচ (টাকায়)। Profit & Loss এই হিসাব ব্যবহার করে।")} />
      <ul className="grid grid-cols-2 gap-3 md:gap-4 lg:grid-cols-3">
        {[
          [t("Spent this month", "এই মাসে খরচ"), tk(month._sum.amount)],
          [t("Spent in the last 7 days", "শেষ ৭ দিনে খরচ"), tk(week._sum.amount)],
          [t("Entries", "মোট এন্ট্রি"), String(total)],
        ].map(([l, v]) => (
          <li key={l} className="rounded-2xl bg-card p-4 ring-1 ring-border/70 md:p-5">
            <p className="text-sm font-semibold text-muted-foreground">{l}</p>
            <p className="font-display mt-1 text-2xl font-bold text-ocean-deep md:text-3xl">{v}</p>
          </li>
        ))}
      </ul>
      {!metaConnected && (
        <p className="rounded-2xl bg-sky-50 p-4 font-bangla text-sm text-sky-900 ring-1 ring-sky-200">
          {t("Connect Meta Ads and daily spend comes in here by itself.", "Meta Ads সংযোগ করলে প্রতিদিনের খরচ নিজে থেকেই এখানে চলে আসবে।")}{" "}
          <Link href="/admin/ads" className="font-semibold underline">
            {t("Connect Meta Ads", "Meta Ads সংযোগ করুন")}
          </Link>
          {t(". Other ad costs (Google, Boost…) can be added by hand.", "। অন্য বিজ্ঞাপনের খরচ (Google, Boost ইত্যাদি) হাতে যোগ করতে পারেন।")}
        </p>
      )}
      <AdSpendList
        today={today}
        metaConnected={metaConnected}
        canDelete={hasPermission(admin, "delete")}
        rows={rows.map((r) => ({ id: r.id, day: r.day, amount: r.amount, note: r.note, fromMeta: !!r.metaDay }))}
      />
      {total > PAGE && (
        <nav className="flex justify-between text-sm" aria-label="Pagination">
          {page > 1 ? <Link href={`/admin/ad-spends?page=${page - 1}`} className="rounded-lg border bg-card px-3 py-1.5 font-semibold">{t("Previous", "আগের")}</Link> : <span />}
          {page * PAGE < total && <Link href={`/admin/ad-spends?page=${page + 1}`} className="rounded-lg border bg-card px-3 py-1.5 font-semibold">{t("Next", "পরের")}</Link>}
        </nav>
      )}
    </div>
  );
}
