import type { Metadata } from "next";
import { RangeTabs } from "@/components/admin/overview/cards";
import { FeeSettings } from "@/components/admin/profit/fee-settings";
import { CountCards, MissingCost, MoneyCards, OrderBreakdown } from "@/components/admin/profit/pnl-view";
import { PageHeader } from "@/components/admin/ui";
import { autoSyncAdSpend } from "@/lib/ad-spend";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { parseRange } from "@/lib/overview/range";
import { getProfitAndLoss } from "@/lib/profit";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Profit & Loss" };

/** লাভ-ক্ষতি: delivered income minus product cost, courier, gateway and ad spend. */
export default async function ProfitPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [, lang] = await Promise.all([requirePermissionPage("profit"), getAdminLang()]);
  const t = makeT(lang);
  const range = parseRange({ range: "month", ...(await props.searchParams) }, lang);
  await autoSyncAdSpend();
  const p = await getProfitAndLoss(range);

  return (
    <div className="space-y-5 md:space-y-6">
      <PageHeader title={t("Profit & Loss", "লাভ-ক্ষতি (Profit & Loss)")} description={t("What came in, what it cost and the real profit, for any period.", "কোন সময়ে কত আয়, কত খরচ আর আসল লাভ কত।")} />
      <RangeTabs range={range} lang={lang} base="/admin/profit" />
      <p className="font-bangla text-sm text-muted-foreground">
        {lang === "en" ? (
          <>
            Profit counts only <strong>Delivered</strong> orders. Money from orders still in progress is left out until they are delivered or cancelled.
          </>
        ) : (
          <>
            লাভ ধরা হয়েছে শুধু <strong>Delivered</strong> অর্ডার থেকে। চলমান অর্ডারের টাকা এখনো হিসাবের বাইরে, ডেলিভারি বা বাতিল হলে হিসাবে ঢুকবে।
          </>
        )}
      </p>
      <MoneyCards p={p} lang={lang} />
      <CountCards p={p} lang={lang} />
      <MissingCost p={p} lang={lang} />
      <OrderBreakdown p={p} lang={lang} />
      <details className="rounded-2xl bg-card p-4 ring-1 ring-border/70 md:p-5">
        <summary className="cursor-pointer font-semibold text-ocean-deep">{t("How it is worked out, and fee settings", "হিসাব কীভাবে হয় ও ফি সেটিংস")}</summary>
        <ul className="mt-3 mb-4 list-disc space-y-1 pl-5 font-bangla text-sm leading-relaxed text-muted-foreground">
          <li>{t("Collected = total of delivered orders (products + the delivery charge the customer paid).", "আদায় = Delivered অর্ডারের মোট টাকা (প্রোডাক্ট + কাস্টমারের দেওয়া ডেলিভারি চার্জ)।")}</li>
          <li>{t("Buying cost = pieces × the product's buying price (set in Products).", "কেনা দাম = পিস × প্রোডাক্টের কেনা দাম (Products-এ বসানো)।")}</li>
          <li>{t("Courier = delivery charge + COD fee; for returns the delivery charge is a cost.", "কুরিয়ার = ডেলিভারি চার্জ + COD ফি; ফেরত এলে ডেলিভারি চার্জ খরচ ধরা হয়।")}</li>
          <li>{t("Ad cost = Ad Spends for those days (synced from Meta, the rest added by hand).", "Ad খরচ = Ad Spends-এর ওই দিনগুলোর খরচ (Meta থেকে নিজে আসে, বাকিটা হাতে যোগ করা যায়)।")}</li>
          <li>{t("Net profit = collected − buying cost − courier − gateway fee − ad cost.", "নিট লাভ = আদায় − কেনা দাম − কুরিয়ার − Gateway ফি − Ad খরচ।")}</li>
        </ul>
        <FeeSettings codPct={p.settings.codPct} gatewayPct={p.settings.gatewayPct} />
      </details>
    </div>
  );
}
