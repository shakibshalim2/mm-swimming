"use client";

import Link from "next/link";
import { CheckCircle2, CircleAlert, Loader2, MessageCircle, MessageSquareText, RotateCw } from "lucide-react";
import { resendOrderMessage } from "@/app/admin/actions/order-messages";
import { ORDER_MESSAGE_EVENTS, ORDER_MESSAGE_INFO, type OrderMessageEvent } from "@/lib/order-messages/config";
import { cn } from "@/lib/utils";
import { useAdminLang, useT } from "../prefs";
import { Card } from "../ui";
import { useAction } from "../use-action";

export type SentSms = { id: number; kind: string; ok: boolean; error: string | null; at: string };

/** Older logs used these names for the two first messages. */
const OLD_KIND: Record<string, OrderMessageEvent> = { order: "ORDER_PLACED", delivered: "ORDER_DELIVERED" };

/** What the customer was told at each step, with Resend (SMS) and a ready WhatsApp message. */
export function OrderMessages({ orderId, phone, logs, previews, smsReady }: { orderId: number; phone: string; logs: SentSms[]; previews: Partial<Record<OrderMessageEvent, string>>; smsReady: boolean }) {
  const t = useT();
  const lang = useAdminLang();
  const { run, busy, pending } = useAction();
  const wa = `88${phone.replace(/\D/g, "").replace(/^88/, "")}`;
  const lastOf = (e: OrderMessageEvent) => logs.find((l) => l.kind === e || OLD_KIND[l.kind] === e);

  return (
    <Card className="p-4">
      <h2 className="mb-1 flex items-center gap-2 font-bold text-ocean-deep">
        <MessageSquareText className="size-4 text-ocean" /> {t("Customer messages", "কাস্টমারকে মেসেজ")}
      </h2>
      {!smsReady && (
        <p className="mb-3 rounded-lg bg-amber-50 p-2.5 font-bangla text-xs text-amber-900">
          {t("SMS is not connected, so nothing goes out by itself. Use WhatsApp, or add the SMS key in", "SMS সংযোগ নেই, তাই নিজে থেকে কিছু যাচ্ছে না। WhatsApp ব্যবহার করুন, অথবা SMS key বসান:")}{" "}
          <Link href="/admin/sms" className="font-semibold underline">
            {t("Messages & SMS", "মেসেজ ও SMS")}
          </Link>
        </p>
      )}
      <ul className="divide-y">
        {ORDER_MESSAGE_EVENTS.map((e) => {
          const last = lastOf(e);
          const text = previews[e] ?? "";
          return (
            <li key={e} className="flex flex-wrap items-center gap-2 py-2.5">
              <span className="min-w-0 flex-1">
                <span className="block text-sm font-semibold">{ORDER_MESSAGE_INFO[e].label[lang]}</span>
                {last ? (
                  <span className={cn("flex items-center gap-1 text-xs", last.ok ? "text-emerald-700" : "text-rose-700")}>
                    {last.ok ? <CheckCircle2 className="size-3.5" /> : <CircleAlert className="size-3.5" />}
                    {last.ok ? t("Sent", "পাঠানো হয়েছে") : last.error || t("Failed", "যায়নি")} · {last.at}
                  </span>
                ) : (
                  <span className="text-xs text-muted-foreground">{text ? t("Not sent", "পাঠানো হয়নি") : t("Switched off", "বন্ধ করা আছে")}</span>
                )}
              </span>
              {text && (
                <a
                  href={`https://wa.me/${wa}?text=${encodeURIComponent(text)}`}
                  target="_blank"
                  rel="noreferrer"
                  className="grid size-8 place-items-center rounded-lg bg-emerald-50 text-emerald-700 hover:bg-emerald-100"
                  aria-label={t("Send on WhatsApp", "WhatsApp-এ পাঠান")}
                  title={t("Send on WhatsApp", "WhatsApp-এ পাঠান")}
                >
                  <MessageCircle className="size-4" />
                </a>
              )}
              {smsReady && (
                <button
                  type="button"
                  disabled={pending}
                  onClick={() => run(e, () => resendOrderMessage(orderId, e))}
                  className="grid size-8 place-items-center rounded-lg bg-muted text-foreground/80 hover:bg-shallow disabled:opacity-50"
                  aria-label={last ? t("Send the SMS again", "SMS আবার পাঠান") : t("Send SMS now", "এখন SMS পাঠান")}
                  title={last ? t("Send the SMS again", "SMS আবার পাঠান") : t("Send SMS now", "এখন SMS পাঠান")}
                >
                  {busy(e) ? <Loader2 className="size-4 animate-spin" /> : <RotateCw className="size-4" />}
                </button>
              )}
            </li>
          );
        })}
      </ul>
    </Card>
  );
}
