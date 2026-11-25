import type { Metadata } from "next";
import { RangeTabs } from "@/components/admin/overview/cards";
import { FeeSettings } from "@/components/admin/profit/fee-settings";
import { CountCards, MissingCost, MoneyCards, OrderBreakdown } from "@/components/admin/profit/pnl-view";
import { PageHeader } from "@/components/admin/ui";
import { autoSyncAdSpend } from "@/lib/ad-spend";
import { requirePermissionPage } from "@/lib/auth";
import { parseRange } from "@/lib/overview/range";
import { getProfitAndLoss } from "@/lib/profit";

export const metadata: Metadata = { title: "Profit & Loss" };

/** লাভ-ক্ষতি: delivered income minus product cost, courier, gateway and ad spend. */
export default async function ProfitPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  await requirePermissionPage("profit");
  const range = parseRange({ range: "month", ...(await props.searchParams) });
  await autoSyncAdSpend();
  const p = await getProfitAndLoss(range);

  return (
    <div className="space-y-5 md:space-y-6">
      <PageHeader title="লাভ-ক্ষতি (Profit & Loss)" description="কোন সময়ে কত আয়, কত খরচ আর আসল লাভ কত।" />
      <RangeTabs range={range} base="/admin/profit" />
      <p className="font-bangla text-sm text-muted-foreground">
        লাভ ধরা হয়েছে শুধু <strong>Delivered</strong> অর্ডার থেকে। চলমান অর্ডারের টাকা এখনো হিসাবের বাইরে, ডেলিভারি বা বাতিল হলে হিসাবে ঢুকবে।
      </p>
      <MoneyCards p={p} />
      <CountCards p={p} />
      <MissingCost p={p} />
      <OrderBreakdown p={p} />
      <details className="rounded-2xl bg-white p-4 ring-1 ring-border/70 md:p-5">
        <summary className="cursor-pointer font-semibold text-ocean-deep">হিসাব কীভাবে হয় ও ফি সেটিংস</summary>
        <ul className="mt-3 mb-4 list-disc space-y-1 pl-5 font-bangla text-sm leading-relaxed text-muted-foreground">
          <li>আদায় = Delivered অর্ডারের মোট টাকা (প্রোডাক্ট + কাস্টমারের দেওয়া ডেলিভারি চার্জ)।</li>
          <li>কেনা দাম = পিস × প্রোডাক্টের কেনা দাম (Products-এ বসানো)।</li>
          <li>কুরিয়ার = ডেলিভারি চার্জ + COD ফি; ফেরত এলে ডেলিভারি চার্জ খরচ ধরা হয়।</li>
          <li>Ad খরচ = Ad Spends-এর ওই দিনগুলোর খরচ (Meta থেকে নিজে আসে, বাকিটা হাতে যোগ করা যায়)।</li>
          <li>নিট লাভ = আদায় − কেনা দাম − কুরিয়ার − Gateway ফি − Ad খরচ।</li>
        </ul>
        <FeeSettings codPct={p.settings.codPct} gatewayPct={p.settings.gatewayPct} />
      </details>
    </div>
  );
}
