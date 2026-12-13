import type { Metadata } from "next";
import { CircleAlert, RefreshCw } from "lucide-react";
import { AdsSetup } from "@/components/admin/ads/ads-setup";
import { AdsSummary, AdsTable, LEVELS, LevelTabs } from "@/components/admin/ads/ads-report";
import { RangeTabs } from "@/components/admin/overview/cards";
import { PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAdsReport, MetaError, type AdsLevel, type AdsReport } from "@/lib/meta-ads";
import { parseRange } from "@/lib/overview/range";
import { hasPermission } from "@/lib/permissions";
import { decryptSecret, maskSecret } from "@/lib/secrets";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Meta Ads" };

/** Facebook/Instagram ad spend and results, read live from the Meta Marketing API. */
export default async function AdsPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [admin, lang] = await Promise.all([requirePermissionPage("ads"), getAdminLang()]);
  const t = makeT(lang);
  const sp = await props.searchParams;
  const range = parseRange({ range: "7d", ...sp }, lang);
  const levelParam = Array.isArray(sp.level) ? sp.level[0] : sp.level;
  const level: AdsLevel = LEVELS.some((l) => l.key === levelParam) ? (levelParam as AdsLevel) : "campaign";

  const s = await prisma.siteSetting.findUnique({ where: { id: 1 }, select: { metaAdsTokenEnc: true, metaAdAccountId: true, usdToBdt: true } });
  const token = decryptSecret(s?.metaAdsTokenEnc);
  const connected = !!(token && s?.metaAdAccountId);

  let report: AdsReport | null = null;
  let error: string | null = null;
  if (connected) {
    try {
      report = await getAdsReport(level, range.from ? range.fromInput : null, range.toInput);
    } catch (e) {
      error = e instanceof MetaError ? e.message : t("Could not load data from Meta. Try again in a little while.", "Meta থেকে ডেটা আনা যায়নি। একটু পরে আবার দেখুন।");
    }
  }

  const keep = { level };
  const levelHref = (l: AdsLevel) => `/admin/ads?${new URLSearchParams({ range: range.key, ...(range.key === "custom" ? { from: range.fromInput, to: range.toInput } : {}), level: l })}`;
  const setup = (
    <AdsSetup
      connected={connected}
      maskedToken={token ? maskSecret(token) : null}
      accountId={s?.metaAdAccountId ? `act_${s.metaAdAccountId}` : ""}
      usdToBdt={s?.usdToBdt ?? null}
      canRemove={hasPermission(admin, "delete")}
    />
  );

  return (
    <div className="space-y-5 md:space-y-6">
      <PageHeader
        title="Meta Ads"
        description={report ? `${report.account.name} · ${report.account.currency}` : t("Facebook and Instagram ad spend and results", "Facebook ও Instagram বিজ্ঞাপনের খরচ ও ফলাফল")}
      />
      {!connected ? (
        setup
      ) : (
        <>
          <RangeTabs range={range} lang={lang} base="/admin/ads" keep={keep} />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <LevelTabs level={level} href={levelHref} />
            <p className="flex items-center gap-3 text-sm font-semibold text-muted-foreground">
              {report?.usdToBdt && report.account.currency === "USD" && <span>{t("Dollar rate", "ডলার রেট")}: ৳{report.usdToBdt}</span>}
              {report && (
                <span className="flex items-center gap-1">
                  <RefreshCw className="size-3.5" />
                  {new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" }).format(new Date(report.fetchedAt))}
                </span>
              )}
            </p>
          </div>
          {error && (
            <p className="flex items-start gap-2 rounded-2xl bg-rose-50 p-4 font-bangla text-rose-800 ring-1 ring-rose-200">
              <CircleAlert className="mt-0.5 size-5 shrink-0" /> {error}
            </p>
          )}
          {report && (
            <>
              <AdsSummary r={report} level={level} lang={lang} />
              <AdsTable r={report} level={level} lang={lang} />
            </>
          )}
          <details className="group">
            <summary className="cursor-pointer list-none text-sm font-semibold text-ocean hover:underline [&::-webkit-details-marker]:hidden">{t("Connection settings (token, account, dollar rate)", "সংযোগের সেটিংস (token, account, ডলার রেট)")}</summary>
            <div className="mt-3">{setup}</div>
          </details>
        </>
      )}
    </div>
  );
}
