import type { Metadata } from "next";
import { CheckCircle2, CircleAlert, XCircle } from "lucide-react";
import { SmsSetup, SmsTemplates } from "@/components/admin/sms/sms-forms";
import { Card, PageHeader } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { daysAgo } from "@/lib/overview/range";
import { getSmsSettings, SMS_DEFAULTS, smsReady } from "@/lib/sms";
import { maskSecret } from "@/lib/secrets";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "SMS" };

const KIND: Record<string, string> = { order: "অর্ডার", delivered: "ডেলিভারি/রিভিউ", otp: "লগইন কোড", test: "টেস্ট" };

/** BulkSMSBD key, message texts and the log of sent SMS. */
export default async function SmsPage() {
  await requirePermissionPage("sms");
  const [s, raw, logs, sent24] = await Promise.all([
    getSmsSettings(),
    prisma.siteSetting.findUnique({ where: { id: 1 }, select: { smsOrderTemplate: true, smsDeliveredTemplate: true, smsOtpTemplate: true } }),
    prisma.smsLog.findMany({ orderBy: { createdAt: "desc" }, take: 60 }),
    prisma.smsLog.groupBy({ by: ["ok"], where: { createdAt: { gt: daysAgo(1) } }, _count: true }),
  ]);
  const ready = smsReady(s);
  const okCount = sent24.find((g) => g.ok)?._count ?? 0;
  const failCount = sent24.find((g) => !g.ok)?._count ?? 0;

  return (
    <>
      <PageHeader title="SMS" description="অর্ডার কনফার্মেশন, ডেলিভারির পর রিভিউ অনুরোধ ও কাস্টমার লগইন কোড — সব SMS এখান থেকে।" />

      <div
        className={cn(
          "mb-5 flex items-start gap-3 rounded-2xl p-4 font-bangla text-sm ring-1",
          ready ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-amber-50 text-amber-900 ring-amber-200",
        )}
      >
        {ready ? <CheckCircle2 className="mt-0.5 size-5 shrink-0" /> : <CircleAlert className="mt-0.5 size-5 shrink-0" />}
        <div>
          <p className="font-semibold">{ready ? "SMS চালু আছে" : "SMS এখনো চালু হয়নি"}</p>
          <p>
            {ready
              ? `গত ২৪ ঘণ্টায় ${okCount} টি SMS গেছে${failCount ? `, ${failCount} টি যায়নি (নিচের লগ দেখুন)` : ""}।`
              : "API key ও Sender ID দিয়ে “SMS চালু” করে সেভ করুন। তার আগে কাস্টমার লগইন (OTP) কাজ করবে না।"}
          </p>
        </div>
      </div>

      <div className="space-y-5">
        <SmsSetup initial={{ maskedKey: maskSecret(s.apiKey), senderId: s.senderId ?? "", enabled: s.enabled }} />
        <SmsTemplates
          initial={{
            orderEnabled: s.orderEnabled,
            orderTemplate: raw?.smsOrderTemplate ?? "",
            deliveredEnabled: s.deliveredEnabled,
            deliveredTemplate: raw?.smsDeliveredTemplate ?? "",
            otpTemplate: raw?.smsOtpTemplate ?? "",
          }}
          defaults={SMS_DEFAULTS}
        />

        <Card className="overflow-hidden">
          <h2 className="border-b px-4 py-3 font-bold text-ocean-deep md:px-5">SMS লগ (সর্বশেষ ৬০টি)</h2>
          {logs.length === 0 ? (
            <p className="p-8 text-center font-bangla text-muted-foreground">এখনো কোনো SMS পাঠানো হয়নি।</p>
          ) : (
            <ul className="divide-y">
              {logs.map((l) => (
                <li key={l.id} className="grid gap-1 px-4 py-3 text-sm md:grid-cols-[9rem_8rem_7rem_1fr] md:items-start md:gap-3 md:px-5">
                  <span className="text-xs text-muted-foreground">{formatDateTime(l.createdAt)}</span>
                  <span className="font-mono text-xs">{l.phone}</span>
                  <span className="text-xs font-semibold">{KIND[l.kind] ?? l.kind}</span>
                  <span className="min-w-0">
                    <span className={cn("mr-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", l.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
                      {l.ok ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />} {l.ok ? "গেছে" : l.error}
                    </span>
                    <span className="font-bangla text-foreground/75 [overflow-wrap:anywhere]">{l.message}</span>
                  </span>
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>
    </>
  );
}
