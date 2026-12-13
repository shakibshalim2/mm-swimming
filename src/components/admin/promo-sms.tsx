"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { Loader2, Megaphone, Send } from "lucide-react";
import { countPromoAudience, sendPromoSms } from "@/app/admin/actions/promo-sms";
import { renderMessage, smsParts } from "@/lib/order-messages/config";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { useT } from "./prefs";
import { Card, inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

type Past = { id: number; when: string; audience: string; total: number; sent: number; failed: number; coupon: string | null; message: string };

/** Offer SMS to many customers at once, with an optional coupon code. */
export function PromoSms({ smsReady, coupons, past }: { smsReady: boolean; coupons: string[]; past: Past[] }) {
  const t = useT();
  const { run, busy, pending } = useAction();
  const [audience, setAudience] = useState<"ALL" | "DELIVERED" | "RECENT">("DELIVERED");
  const [coupon, setCoupon] = useState(coupons[0] ?? "");
  const [message, setMessage] = useState("{name}, MM Swimming-এ বিশেষ ছাড়! কোড {code} দিয়ে অর্ডার করুন: mmswimming.com");
  const [count, setCount] = useState<number | null>(null);
  const [, start] = useTransition();
  useEffect(() => {
    start(async () => setCount(await countPromoAudience(audience)));
  }, [audience]);
  const preview = renderMessage(message, { name: "রহিম", code: coupon });
  const parts = smsParts(preview);
  const audiences = [
    ["DELIVERED", t("Bought before (delivered)", "আগে কিনেছেন (ডেলিভারি হয়েছে)")],
    ["RECENT", t("Ordered in the last 90 days", "গত ৯০ দিনে অর্ডার করেছেন")],
    ["ALL", t("Everyone who ordered", "যারা অর্ডার করেছেন সবাই")],
  ] as const;

  return (
    <Card className="mt-6 p-4 md:p-5">
      <h2 className="flex items-center gap-2 font-bold text-ocean-deep">
        <Megaphone className="size-5 text-ocean" /> {t("Offer SMS to customers", "কাস্টমারদের অফার SMS")}
      </h2>
      <p className="mt-1 mb-4 font-bangla text-sm text-muted-foreground">
        {t("Send a coupon or offer to many customers at once. {name} becomes each customer's name, {code} the coupon.", "একসাথে অনেক কাস্টমারকে কুপন বা অফার পাঠান। {name} প্রতিটি কাস্টমারের নাম, {code} কুপন কোড হয়ে যাবে।")}
      </p>
      {!smsReady && (
        <p className="mb-4 rounded-lg bg-amber-50 p-3 font-bangla text-sm text-amber-900">
          {t("SMS is not connected yet. Add the key in", "SMS এখনো যুক্ত নেই। key বসান:")}{" "}
          <Link href="/admin/sms" className="font-semibold underline">
            {t("Messages & SMS", "মেসেজ ও SMS")}
          </Link>
        </p>
      )}
      <div className="grid gap-3 md:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="promo-aud">
            {t("Send to", "কাদের পাঠাবেন")}
          </label>
          <select id="promo-aud" className={inputClass} value={audience} onChange={(e) => setAudience(e.target.value as typeof audience)}>
            {audiences.map(([k, l]) => (
              <option key={k} value={k}>
                {l}
              </option>
            ))}
          </select>
          <p className="mt-1 text-xs text-muted-foreground">{count === null ? "…" : t(`${count} customers`, `${count} জন কাস্টমার`)}</p>
        </div>
        <div>
          <label className={labelClass} htmlFor="promo-coupon">
            {t("Coupon (optional)", "কুপন (ঐচ্ছিক)")}
          </label>
          <select id="promo-coupon" className={inputClass} value={coupon} onChange={(e) => setCoupon(e.target.value)}>
            <option value="">{t("No coupon", "কুপন ছাড়া")}</option>
            {coupons.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
        <div className="md:col-span-2">
          <label className={labelClass} htmlFor="promo-msg">
            {t("Message", "মেসেজ")}
          </label>
          <textarea id="promo-msg" rows={3} maxLength={480} className={cn(inputClass, "h-auto py-2 font-bangla")} value={message} onChange={(e) => setMessage(e.target.value)} />
          <p className="mt-2 rounded-lg bg-card p-2 font-bangla text-xs ring-1 ring-border">
            <span className="font-semibold text-muted-foreground">{t("Customer sees", "কাস্টমার দেখবেন")}: </span>
            {preview}
          </p>
          <p className={cn("mt-1 text-xs", parts > 1 ? "font-semibold text-amber-700" : "text-muted-foreground")}>
            {t(`${preview.length} letters · ${parts} SMS each`, `${preview.length} অক্ষর · প্রতিজনে ${parts} SMS`)}
            {count ? t(` · about ${count * parts} SMS in all`, ` · মোট প্রায় ${count * parts} SMS`) : ""}
          </p>
        </div>
      </div>
      <ConfirmButton
        title={t(`Send to ${count ?? 0} customers?`, `${count ?? 0} জন কাস্টমারকে পাঠাবেন?`)}
        description={t("SMS cost comes from your BulkSMSBD balance. This cannot be stopped once started.", "SMS-এর খরচ BulkSMSBD ব্যালেন্স থেকে কাটবে। একবার শুরু হলে থামানো যাবে না।")}
        confirmLabel={t("Send", "পাঠান")}
        variant="default"
        size="default"
        disabled={pending || !smsReady || !count}
        onConfirm={() => run("send", () => sendPromoSms({ audience, message, couponCode: coupon }))}
      >
        {busy("send") ? <Loader2 className="animate-spin" /> : <Send />} {t("Send offer SMS", "অফার SMS পাঠান")}
      </ConfirmButton>

      {past.length > 0 && (
        <div className="mt-5 border-t pt-4">
          <p className="mb-2 text-sm font-semibold">{t("Sent before", "আগে পাঠানো")}</p>
          <ul className="divide-y text-sm">
            {past.map((p) => (
              <li key={p.id} className="py-2">
                <p className="text-xs text-muted-foreground">
                  {p.when} · {p.coupon ?? t("no coupon", "কুপন ছাড়া")} · {t(`${p.sent}/${p.total} sent`, `${p.total} জনের মধ্যে ${p.sent} জনকে গেছে`)}
                  {p.failed ? t(`, ${p.failed} failed`, `, ${p.failed} টি যায়নি`) : ""}
                </p>
                <p className="line-clamp-2 font-bangla">{p.message}</p>
              </li>
            ))}
          </ul>
        </div>
      )}
    </Card>
  );
}
