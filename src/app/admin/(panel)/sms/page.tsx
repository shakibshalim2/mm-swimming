import type { Metadata } from "next";
import { CheckCircle2, CircleAlert, XCircle } from "lucide-react";
import { OrderTemplates } from "@/components/admin/sms/order-templates";
import { OtpTemplate, SmsSetup } from "@/components/admin/sms/sms-forms";
import { Card, PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { ORDER_MESSAGE_EVENTS, ORDER_MESSAGE_INFO, type OrderMessageEvent } from "@/lib/order-messages/config";
import { getMessageTemplates } from "@/lib/order-messages/send";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { daysAgo } from "@/lib/overview/range";
import { getSmsSettings, SMS_DEFAULTS, smsReady } from "@/lib/sms";
import { maskSecret } from "@/lib/secrets";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Messages & SMS" };

const KIND: Record<string, { en: string; bn: string }> = {
  order: ORDER_MESSAGE_INFO.ORDER_PLACED.label,
  delivered: ORDER_MESSAGE_INFO.ORDER_DELIVERED.label,
  otp: { en: "Login code", bn: "লগইন কোড" },
  test: { en: "Test", bn: "টেস্ট" },
  ...Object.fromEntries(ORDER_MESSAGE_EVENTS.map((e: OrderMessageEvent) => [e, ORDER_MESSAGE_INFO[e].label])),
};

/** BulkSMSBD key, message texts and the log of sent SMS. */
export default async function SmsPage() {
  const [, lang] = await Promise.all([requirePermissionPage("sms"), getAdminLang()]);
  const t = makeT(lang);
  const [s, raw, logs, sent24, templates] = await Promise.all([
    getSmsSettings(),
    prisma.siteSetting.findUnique({ where: { id: 1 }, select: { smsOrderTemplate: true, smsDeliveredTemplate: true, smsOtpTemplate: true } }),
    prisma.smsLog.findMany({ orderBy: { createdAt: "desc" }, take: 60 }),
    prisma.smsLog.groupBy({ by: ["ok"], where: { createdAt: { gt: daysAgo(1) } }, _count: true }),
    getMessageTemplates(),
  ]);
  const ready = smsReady(s);
  const okCount = sent24.find((g) => g.ok)?._count ?? 0;
  const failCount = sent24.find((g) => !g.ok)?._count ?? 0;

  return (
    <>
      <PageHeader
        title={t("Messages & SMS", "মেসেজ ও SMS")}
        description={t("What customers are told at each order step, the login code, and the SMS gateway.", "অর্ডারের প্রতিটি ধাপে কাস্টমার কী মেসেজ পাবেন, লগইন কোড আর SMS গেটওয়ে।")}
      />

      <div
        className={cn(
          "mb-5 flex items-start gap-3 rounded-2xl p-4 font-bangla text-sm ring-1",
          ready ? "bg-emerald-50 text-emerald-900 ring-emerald-200" : "bg-amber-50 text-amber-900 ring-amber-200",
        )}
      >
        {ready ? <CheckCircle2 className="mt-0.5 size-5 shrink-0" /> : <CircleAlert className="mt-0.5 size-5 shrink-0" />}
        <div>
          <p className="font-semibold">{ready ? t("SMS is on", "SMS চালু আছে") : t("SMS is not on yet", "SMS এখনো চালু হয়নি")}</p>
          <p>
            {ready
              ? t(
                  `${okCount} SMS went out in the last 24 hours${failCount ? `, ${failCount} failed (see the log below)` : ""}.`,
                  `গত ২৪ ঘণ্টায় ${okCount} টি SMS গেছে${failCount ? `, ${failCount} টি যায়নি (নিচের লগ দেখুন)` : ""}।`,
                )
              : t(
                  "Add the API key and Sender ID, switch “SMS on” and save. Until then customer login (OTP) does not work; use the WhatsApp buttons on orders.",
                  "API key ও Sender ID দিয়ে “SMS চালু” করে সেভ করুন। তার আগে কাস্টমার লগইন (OTP) কাজ করবে না; অর্ডারের WhatsApp বোতাম ব্যবহার করুন।",
                )}
          </p>
        </div>
      </div>

      <div className="space-y-5">
        <SmsSetup initial={{ maskedKey: maskSecret(s.apiKey), senderId: s.senderId ?? "", enabled: s.enabled }} />
        <OrderTemplates templates={templates} />
        <OtpTemplate
          initial={{
            orderEnabled: s.orderEnabled,
            orderTemplate: raw?.smsOrderTemplate ?? "",
            deliveredEnabled: s.deliveredEnabled,
            deliveredTemplate: raw?.smsDeliveredTemplate ?? "",
            otpTemplate: raw?.smsOtpTemplate ?? "",
          }}
          defaultText={SMS_DEFAULTS.otp}
        />

        <Card className="overflow-hidden">
          <h2 className="border-b px-4 py-3 font-bold text-ocean-deep md:px-5">{t("SMS log (latest 60)", "SMS লগ (সর্বশেষ ৬০টি)")}</h2>
          {logs.length === 0 ? (
            <p className="p-8 text-center font-bangla text-muted-foreground">{t("No SMS sent yet.", "এখনো কোনো SMS পাঠানো হয়নি।")}</p>
          ) : (
            <ul className="divide-y">
              {logs.map((l) => (
                <li key={l.id} className="grid gap-1 px-4 py-3 text-sm md:grid-cols-[9rem_8rem_7rem_1fr] md:items-start md:gap-3 md:px-5">
                  <span className="text-xs text-muted-foreground">{formatDateTime(l.createdAt)}</span>
                  <span className="font-mono text-xs">{l.phone}</span>
                  <span className="text-xs font-semibold">{KIND[l.kind]?.[lang] ?? l.kind}</span>
                  <span className="min-w-0">
                    <span className={cn("mr-2 inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", l.ok ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700")}>
                      {l.ok ? <CheckCircle2 className="size-3" /> : <XCircle className="size-3" />} {l.ok ? t("Sent", "গেছে") : l.error}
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
