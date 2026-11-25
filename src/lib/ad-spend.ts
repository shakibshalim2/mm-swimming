import "server-only";
import { prisma } from "@/lib/db";
import { getAdsConfig, getDailySpend, MetaError } from "@/lib/meta-ads";
import { DAY_MS, dhakaDateInput } from "@/lib/overview/range";

/**
 * Copies Meta's daily spend into the AdSpend table (in taka), one row per day.
 * USD accounts need the dollar rate from Admin → Meta Ads.
 */
export async function syncAdSpendFromMeta(days = 90): Promise<{ ok: boolean; message: string; count: number }> {
  const cfg = await getAdsConfig();
  if (!cfg) return { ok: false, message: "Meta Ads সংযোগ করা নেই (Admin → Meta Ads)", count: 0 };
  const until = dhakaDateInput(new Date());
  const since = dhakaDateInput(new Date(Date.now() - (days - 1) * DAY_MS));
  let report;
  try {
    report = await getDailySpend(since, until);
  } catch (e) {
    return { ok: false, message: e instanceof MetaError ? e.message : "Meta থেকে খরচ আনা যায়নি", count: 0 };
  }
  if (!report) return { ok: false, message: "Meta Ads সংযোগ করা নেই", count: 0 };
  const rate = report.currency === "BDT" ? 1 : report.currency === "USD" ? report.usdToBdt : null;
  if (!rate) return { ok: false, message: "ডলার রেট বসানো নেই। Admin → Meta Ads-এ ডলার রেট দিন।", count: 0 };

  const entries = Object.entries(report.days);
  await prisma.$transaction(
    entries.map(([day, spend]) =>
      prisma.adSpend.upsert({
        where: { metaDay: day },
        update: { amount: Math.round(spend * rate * 100) / 100, day },
        create: { day, metaDay: day, amount: Math.round(spend * rate * 100) / 100, note: "Meta API" },
      }),
    ),
  );
  return { ok: true, message: `${entries.length} দিনের খরচ Meta থেকে আপডেট হয়েছে`, count: entries.length };
}

/** Refreshes the last 7 days from Meta when the newest synced row is over 3 hours old. Never throws. */
export async function autoSyncAdSpend(): Promise<void> {
  try {
    const latest = await prisma.adSpend.findFirst({ where: { metaDay: { not: null } }, orderBy: { updatedAt: "desc" }, select: { updatedAt: true } });
    if (latest && Date.now() - latest.updatedAt.getTime() < 3 * 60 * 60 * 1000) return;
    await syncAdSpendFromMeta(latest ? 7 : 90);
  } catch {
    // Reports still work with the rows already saved
  }
}

/** Ad spend in taka per day (yyyy-mm-dd) for a date range; null `from` = all time. */
export async function adSpendByDay(from: string | null, to: string): Promise<Map<string, number>> {
  const rows = await prisma.adSpend.groupBy({
    by: ["day"],
    where: { day: { ...(from ? { gte: from } : {}), lte: to } },
    _sum: { amount: true },
  });
  return new Map(rows.map((r) => [r.day, r._sum.amount ?? 0]));
}
