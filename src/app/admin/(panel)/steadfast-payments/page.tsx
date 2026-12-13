import type { Metadata } from "next";
import Link from "next/link";
import { CircleAlert, Eye } from "lucide-react";
import { refreshSteadfastPayments } from "@/app/admin/actions/steadfast-payments";
import { RefreshButton } from "@/components/admin/refresh-button";
import { Card, PageHeader } from "@/components/admin/ui";
import { makeT, type T } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { steadfastReady } from "@/lib/integrations";
import { dhakaDateInput } from "@/lib/overview/range";
import { getPayouts, type Payout } from "@/lib/steadfast-payments";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Steadfast Payments" };

const PER_PAGE = 10;
const tk = (n: number) => `৳ ${Math.round(n).toLocaleString("en-IN")}`;
const when = (d: string | null) => {
  if (!d) return "—";
  const t = new Date(d);
  return Number.isNaN(t.getTime()) ? d : new Intl.DateTimeFormat("en-GB", { day: "2-digit", month: "short", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" }).format(t);
};
const ago = (iso: string, t: T) => {
  const m = Math.round((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return t("just now", "এইমাত্র");
  if (m < 60) return t(`${m} min ago`, `${m} মিনিট আগে`);
  if (m < 1440) return t(`${Math.round(m / 60)} h ago`, `${Math.round(m / 60)} ঘণ্টা আগে`);
  return t(`${Math.round(m / 1440)} days ago`, `${Math.round(m / 1440)} দিন আগে`);
};

/** Money Steadfast has paid out, what it kept, and what it still holds. */
export default async function SteadfastPaymentsPage(props: { searchParams: Promise<{ page?: string }> }) {
  const [, lang] = await Promise.all([requirePermissionPage("profit"), getAdminLang()]);
  const t = makeT(lang);
  const ready = await steadfastReady();
  const header = (
    <PageHeader
      title={t("Steadfast Payments", "স্টেডফাস্ট পেমেন্ট")}
      description={t("What Steadfast has paid you, what it kept and what it still holds.", "Steadfast থেকে কত টাকা এসেছে, কত কেটেছে আর কত এখনো পাওনা।")}
      actions={ready ? <RefreshButton action={refreshSteadfastPayments} label={t("Fetch from Steadfast now", "এখনই Steadfast থেকে আনুন")} /> : undefined}
    />
  );

  if (!ready) {
    return (
      <>
        {header}
        <Card className="p-6 font-bangla">
          {t("No Steadfast API key yet.", "Steadfast-এর API key বসানো নেই।")}{" "}
          <Link href="/admin/integrations" className="font-semibold text-ocean underline">
            {t("Add the Steadfast key in Integrations", "Integrations-এ Steadfast key দিন")}
          </Link>
          {t(" and payments will show up here by themselves.", ", তারপর এখানে পেমেন্টের হিসাব নিজে থেকে চলে আসবে।")}
        </Card>
      </>
    );
  }

  let data: Awaited<ReturnType<typeof getPayouts>> | null = null;
  let error: string | null = null;
  try {
    data = await getPayouts();
  } catch (e) {
    error = e instanceof Error ? e.message : t("Could not load payments from Steadfast", "Steadfast থেকে পেমেন্ট আনা যায়নি");
  }

  const monthKey = dhakaDateInput(new Date()).slice(0, 7);
  const thisMonth = (data?.payouts ?? []).filter((p) => p.date && dhakaDateInput(new Date(p.date)).slice(0, 7) === monthKey);
  const lastPaid = data?.payouts.find((p) => p.date)?.date;
  const deliveredSince = await prisma.order.count({
    where: { status: "DELIVERED", consignmentId: { not: null }, ...(lastPaid ? { updatedAt: { gt: new Date(lastPaid) } } : {}) },
  });

  const page = Math.max(1, Number.parseInt((await props.searchParams).page ?? "1", 10) || 1);
  const list = data?.payouts ?? [];
  const pageCount = Math.max(1, Math.ceil(list.length / PER_PAGE));
  const rows = list.slice((page - 1) * PER_PAGE, page * PER_PAGE);
  const cols = "lg:grid-cols-[1.1fr_1.4fr_0.8fr_1fr_0.9fr_1fr_0.7fr_0.7fr_auto]";

  return (
    <div className="space-y-5">
      {header}
      {error && (
        <p className="flex items-start gap-2 rounded-2xl bg-rose-50 p-4 font-bangla text-rose-800 ring-1 ring-rose-200">
          <CircleAlert className="mt-0.5 size-5 shrink-0" /> {error}
        </p>
      )}
      {data && (
        <>
          <ul className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
            <Stat label={t("Received this month", "এই মাসে হাতে এসেছে")} value={tk(thisMonth.reduce((s, p) => s + p.total, 0))} sub={t(`${thisMonth.length} payments`, `${thisMonth.length} টি পেমেন্ট`)} tone="text-emerald-700" />
            <Stat label={t("Kept by Steadfast this month", "এই মাসে Steadfast কেটেছে")} value={tk(thisMonth.reduce((s, p) => s + p.charges, 0))} sub={t("Charges and fees", "চার্জ ও ফি")} tone="text-rose-700" />
            <Stat label={t("Held by Steadfast (not paid yet)", "Steadfast-এ জমা (এখনো পাননি)")} value={data.balance === null ? "—" : tk(data.balance)} sub={t(`${deliveredSince} deliveries since the last payment`, `শেষ পেমেন্টের পরে ${deliveredSince} টি ডেলিভারি`)} tone="text-amber-700" />
            <Stat label={t("Last update", "শেষ আপডেট")} value={ago(data.fetchedAt, t)} sub={t("Refreshes itself every hour", "প্রতি ঘণ্টায় নিজে থেকে নতুন হয়")} />
          </ul>

          <Card className="overflow-hidden">
            <div className={cn("hidden gap-3 border-b bg-muted/40 px-5 py-2.5 text-right text-xs font-semibold text-muted-foreground lg:grid", cols)}>
              <span className="text-left">Payment ID</span>
              <span className="text-left">{t("Date", "তারিখ")}</span>
              <span>Parcel</span>
              <span>Amount</span>
              <span>{t("Charge", "চার্জ")}</span>
              <span>{t("Total", "মোট")}</span>
              <span className="text-left">{t("Method", "মাধ্যম")}</span>
              <span className="text-left">Status</span>
              <span />
            </div>
            {rows.length === 0 ? (
              <p className="p-8 text-center font-bangla text-muted-foreground">{t("No payments from Steadfast yet.", "Steadfast থেকে এখনো কোনো পেমেন্ট আসেনি।")}</p>
            ) : (
              <ul className="divide-y">
                {rows.map((p) => (
                  <PayoutRow key={p.id} p={p} cols={cols} t={t} />
                ))}
              </ul>
            )}
            {pageCount > 1 && (
              <nav className="flex items-center justify-between border-t px-4 py-3 text-sm md:px-5" aria-label="Pagination">
                <span className="text-muted-foreground">
                  {t(`${(page - 1) * PER_PAGE + 1}–${Math.min(page * PER_PAGE, list.length)} of ${list.length}`, `${list.length} টির মধ্যে ${(page - 1) * PER_PAGE + 1}–${Math.min(page * PER_PAGE, list.length)}`)}
                </span>
                <div className="flex gap-1">
                  {Array.from({ length: pageCount }, (_, i) => i + 1).map((n) => (
                    <Link key={n} href={`/admin/steadfast-payments?page=${n}`} className={cn("grid size-9 place-items-center rounded-lg font-semibold", n === page ? "bg-ocean text-white" : "ring-1 ring-border hover:ring-ocean")}>
                      {n}
                    </Link>
                  ))}
                </div>
              </nav>
            )}
          </Card>
        </>
      )}
    </div>
  );
}

function Stat({ label, value, sub, tone }: { label: string; value: string; sub: string; tone?: string }) {
  return (
    <li className="rounded-2xl bg-card p-4 ring-1 ring-border/70 md:p-5">
      <p className="text-sm font-semibold text-muted-foreground">{label}</p>
      <p className="font-display mt-1 text-2xl font-bold text-ocean-deep md:text-3xl">{value}</p>
      <p className={cn("mt-0.5 font-bangla text-xs font-semibold md:text-sm", tone ?? "text-muted-foreground")}>{sub}</p>
    </li>
  );
}

function PayoutRow({ p, cols, t }: { p: Payout; cols: string; t: T }) {
  const paid = /paid/i.test(p.status);
  return (
    <li className={cn("grid grid-cols-2 gap-x-3 gap-y-1 px-4 py-3 text-sm lg:items-center lg:px-5 lg:text-right", cols)}>
      <span className="font-bold text-ocean-deep lg:text-left">{p.id}</span>
      <span className="text-right text-muted-foreground lg:text-left">{when(p.date)}</span>
      <Cell l="Parcel" v={p.paidBills ? String(p.paidBills) : "—"} />
      <Cell l="Amount" v={tk(p.amount)} />
      <Cell l={t("Charge", "চার্জ")} v={tk(p.charges)} />
      <Cell l={t("Total", "মোট")} v={tk(p.total)} bold />
      <span className="lg:text-left">{p.method}</span>
      <span className="text-right lg:text-left">
        <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", paid ? "bg-emerald-50 text-emerald-700" : "bg-amber-50 text-amber-700")}>{p.status}</span>
      </span>
      <Link href={`/admin/steadfast-payments/${encodeURIComponent(p.id)}`} className="col-span-2 inline-flex items-center justify-center gap-1.5 rounded-lg bg-muted px-3 py-1.5 font-semibold hover:bg-shallow lg:col-span-1">
        <Eye className="size-4" /> {t("View", "দেখুন")}
      </Link>
    </li>
  );
}

function Cell({ l, v, bold }: { l: string; v: string; bold?: boolean }) {
  return (
    <span className="flex justify-between gap-2 lg:block">
      <span className="text-xs text-muted-foreground lg:hidden">{l}</span>
      <span className={cn(bold && "font-bold")}>{v}</span>
    </span>
  );
}
