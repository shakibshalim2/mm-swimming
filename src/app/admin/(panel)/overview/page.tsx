import type { Metadata } from "next";
import { Banner, GroupCards, RangeTabs, RateCards } from "@/components/admin/overview/cards";
import { Guide, OutcomeDonut } from "@/components/admin/overview/outcome";
import { AllTimeTable, DeletedList, ProductTable } from "@/components/admin/overview/tables";
import { PageHeader } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { getOverview } from "@/lib/overview/data";
import { greeting, parseRange } from "@/lib/overview/range";

export const metadata: Metadata = { title: "Order Overview" };

/** Sales summary in Bangla: pick a period, see counts, money, rates, products and deletions. */
export default async function OverviewPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const admin = await requirePermissionPage("dashboard");
  const range = parseRange(await props.searchParams);
  const o = await getOverview(range);

  return (
    <div className="space-y-5 md:space-y-6">
      <PageHeader title="Order Overview" description="অর্ডারের পুরো হিসাব এক জায়গায়। সময় বাছাই করে দেখুন।" />
      <Banner hello={greeting()} name={admin.name} range={range} o={o} />
      <RangeTabs range={range} />
      <p className="font-bangla text-sm text-muted-foreground">অর্ডার গোনা হয়েছে অর্ডারের তারিখ ধরে, ডিলিট গোনা হয়েছে ডিলিট করার তারিখ ধরে।</p>
      <GroupCards o={o} />
      <RateCards o={o} />
      <div className="grid gap-5 md:gap-6 lg:grid-cols-[1fr_380px] 2xl:grid-cols-[1fr_440px]">
        <ProductTable o={o} label={range.label} />
        <div className="space-y-5 md:space-y-6">
          <OutcomeDonut o={o} label={range.label} />
          <Guide />
        </div>
      </div>
      <div className="grid gap-5 md:gap-6 xl:grid-cols-2">
        <AllTimeTable o={o} />
        <DeletedList o={o} label={range.label} />
      </div>
    </div>
  );
}
