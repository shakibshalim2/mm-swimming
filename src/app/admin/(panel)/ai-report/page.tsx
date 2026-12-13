import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { Bot, Brain, CalendarDays, CircleAlert } from "lucide-react";
import { BrainButton, RegenerateButton } from "@/components/admin/ai-report/ai-buttons";
import { Alerts, MetricCards } from "@/components/admin/ai-report/report-parts";
import { RichText } from "@/components/shop/rich-text";
import { Card, PageHeader } from "@/components/admin/ui";
import { generateDailyReport, getAlerts, dayMetrics, reportAi } from "@/lib/ai-report";
import { autoSyncAdSpend } from "@/lib/ad-spend";
import { makeT, type T } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { daysAgo, dhakaDateInput, msSince } from "@/lib/overview/range";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "AI Report" };

const SIX_HOURS = 6 * 60 * 60 * 1000;
const stamp = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" });
const label = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));

/** The AI-written part; today's report refreshes itself after 6 hours, past days are written once. */
async function DailyAi({ day, today, t }: { day: string; today: string; t: T }) {
  let report = await prisma.aiReport.findUnique({ where: { day_kind: { day, kind: "daily" } } });
  let error: string | null = null;
  const stale = !report || (day === today && msSince(report.createdAt) > SIX_HOURS);
  if (stale) {
    try {
      await generateDailyReport(day);
      report = await prisma.aiReport.findUnique({ where: { day_kind: { day, kind: "daily" } } });
    } catch (e) {
      error = e instanceof Error ? e.message : t("Could not write the AI report", "AI রিপোর্ট বানানো যায়নি");
    }
  }
  return (
    <>
      {error && (
        <p className="mb-3 flex items-start gap-2 rounded-xl bg-rose-50 p-3 font-bangla text-sm text-rose-800">
          <CircleAlert className="mt-0.5 size-4 shrink-0" /> {error}
        </p>
      )}
      {report && (
        <>
          <p className="mb-3 text-xs text-muted-foreground">
            {t("Written", "তৈরি")}: {stamp.format(report.createdAt)}
            {day === today && t(" · refreshes itself after 6 hours", " · ৬ ঘণ্টা পর নিজে থেকে নতুন হবে")}
          </p>
          <div className="rounded-xl bg-shallow/50 p-4 md:p-5 [&_h3]:mt-4 [&_h3]:first:mt-0">
            <RichText text={report.content} />
          </div>
        </>
      )}
    </>
  );
}

/** Daily business report: exact numbers + things to check now + an AI summary in Bangla. */
export default async function AiReportPage(props: { searchParams: Promise<{ day?: string }> }) {
  const [, lang] = await Promise.all([requirePermissionPage("profit"), getAdminLang()]);
  const t = makeT(lang);
  await autoSyncAdSpend();
  const today = dhakaDateInput(new Date());
  const days = Array.from({ length: 7 }, (_, i) => dhakaDateInput(daysAgo(i)));
  const asked = (await props.searchParams).day;
  const day = asked && days.includes(asked) ? asked : today;

  const [m, alerts, ai, brain] = await Promise.all([
    dayMetrics(day),
    getAlerts(lang),
    reportAi(),
    prisma.aiReport.findFirst({ where: { kind: "brain" }, orderBy: { createdAt: "desc" } }),
  ]);

  return (
    <div className="space-y-5 md:space-y-6">
      <PageHeader title={t("Daily Report (AI)", "ডেইলি রিপোর্ট (AI)")} description={t("The day's numbers, what needs a look now, and advice from the AI.", "প্রতিদিনের হিসাব, যা এখনই দেখা দরকার, আর AI-এর পরামর্শ।")} />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav aria-label={t("Day", "দিন")} className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0">
          {days.map((d, i) => (
            <Link
              key={d}
              href={d === today ? "/admin/ai-report" : `/admin/ai-report?day=${d}`}
              className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold", d === day ? "bg-ocean text-white shadow-md shadow-ocean/25" : "bg-card text-ocean-deep ring-1 ring-border hover:ring-ocean/40")}
            >
              {i === 0 ? t("Today", "আজ") : i === 1 ? t("Yesterday", "গতকাল") : label(d)}
            </Link>
          ))}
          {ai && <RegenerateButton day={day} />}
        </nav>
        <p className="flex items-center gap-1.5 text-sm font-semibold text-muted-foreground">
          <CalendarDays className="size-4" /> {label(day)}
        </p>
      </div>

      <MetricCards m={m} lang={lang} />
      <Alerts alerts={alerts} lang={lang} />

      <Card className="p-4 md:p-5">
        <h2 className="mb-3 flex items-center gap-2 text-lg font-bold text-ocean-deep">
          <Bot className="size-5 text-ocean" /> Daily AI Report
        </h2>
        {ai ? (
          <Suspense fallback={<p className="animate-pulse rounded-xl bg-shallow/50 p-5 font-bangla text-muted-foreground">{t("The AI is writing the report… this can take a few seconds.", "AI রিপোর্ট লিখছে… কয়েক সেকেন্ড লাগতে পারে।")}</p>}>
            <DailyAi day={day} today={today} t={t} />
          </Suspense>
        ) : (
          <p className="font-bangla text-muted-foreground">
            {t("For the AI report, add a", "AI রিপোর্ট পেতে")}{" "}
            <Link href="/admin/integrations" className="font-semibold text-ocean underline">
              {t("DeepSeek API key in Integrations", "Integrations-এ DeepSeek API key")}
            </Link>{" "}
            {t("The numbers and “Needs attention” above work without a key.", "বসান। উপরের হিসাব ও “নজর দরকার” key ছাড়াও কাজ করে।")}
          </p>
        )}
      </Card>

      <Card className="p-4 md:p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-lg font-bold text-ocean-deep">
              <Brain className="size-5 text-ocean" /> Business Brain {t("(last 14 days)", "(শেষ ১৪ দিন)")}
            </h2>
            <p className="font-bangla text-sm text-muted-foreground">
              {t("Three key decisions from product trends, profit, customers, courier and ads.", "প্রোডাক্ট ট্রেন্ড, লাভের গতি, কাস্টমার, কুরিয়ার ও বিজ্ঞাপন দেখে ৩টি মূল সিদ্ধান্ত।")}
            </p>
          </div>
          <BrainButton disabled={!ai} />
        </div>
        {brain && (
          <div className="mt-4">
            <p className="mb-2 text-xs text-muted-foreground">{t("Written", "তৈরি")}: {stamp.format(brain.createdAt)}</p>
            <div className="rounded-xl bg-shallow/50 p-4 md:p-5">
              <RichText text={brain.content} />
            </div>
          </div>
        )}
      </Card>
    </div>
  );
}
