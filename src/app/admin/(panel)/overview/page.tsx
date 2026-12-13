import type { Metadata } from "next";
import { Banner, GroupCards, RangeTabs, RateCards } from "@/components/admin/overview/cards";
import { OutcomeDonut } from "@/components/admin/overview/outcome";
import { AllTimeTable, DeletedList, ProductTable } from "@/components/admin/overview/tables";
import { PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { getOverview } from "@/lib/overview/data";
import { greeting, parseRange } from "@/lib/overview/range";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Order Overview" };

/** Sales summary: pick a period, see counts, money, rates, products and deletions. */
export default async function OverviewPage(props: { searchParams: Promise<Record<string, string | string[] | undefined>> }) {
  const [admin, lang] = await Promise.all([requirePermissionPage("dashboard"), getAdminLang()]);
  const t = makeT(lang);
  const range = parseRange(await props.searchParams, lang);
  const o = await getOverview(range);

  return (
    <div className="space-y-5 md:space-y-6">
      <PageHeader title={t("Order Overview", "অর্ডার ওভারভিউ")} description={t("All your order numbers in one place. Pick a period.", "অর্ডারের পুরো হিসাব এক জায়গায়। সময় বাছাই করে দেখুন।")} />
      <Banner hello={greeting(lang)} name={admin.name} range={range} o={o} lang={lang} />
      <RangeTabs range={range} lang={lang} />
      <p className="font-bangla text-sm text-muted-foreground">
        {t("Orders are counted by order date; deletions by the day they were deleted.", "অর্ডার গোনা হয়েছে অর্ডারের তারিখ ধরে, ডিলিট গোনা হয়েছে ডিলিট করার তারিখ ধরে।")}
      </p>
      <GroupCards o={o} lang={lang} />
      <RateCards o={o} lang={lang} />
      <div className="grid gap-5 md:gap-6 lg:grid-cols-[1fr_380px] 2xl:grid-cols-[1fr_440px]">
        <ProductTable o={o} label={range.label} lang={lang} />
        <OutcomeDonut o={o} label={range.label} lang={lang} />
      </div>
      <div className="grid gap-5 md:gap-6 xl:grid-cols-2">
        <AllTimeTable o={o} lang={lang} />
        <DeletedList o={o} label={range.label} lang={lang} />
      </div>
    </div>
  );
}
