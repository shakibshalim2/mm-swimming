"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getT } from "@/lib/admin-lang";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { renderMessage } from "@/lib/order-messages/config";
import { audienceOf, PROMO_AUDIENCES } from "@/lib/promo-sms";
import { rateLimit } from "@/lib/rate-limit";
import { getSmsSettings, sendSms, smsReady } from "@/lib/sms";
import type { ActionResult } from "./orders";

const audienceSchema = z.enum(PROMO_AUDIENCES);

/** How many customers an offer SMS would reach. */
export async function countPromoAudience(audience: unknown): Promise<number> {
  const admin = await requirePermission("sms");
  const a = audienceSchema.safeParse(audience);
  if (!admin || !a.success) return 0;
  return (await audienceOf(a.data)).length;
}

const promoSchema = z.object({
  audience: audienceSchema,
  message: z.string().trim().min(5, "মেসেজ লিখুন").max(480, "মেসেজ ৪৮০ অক্ষরের মধ্যে লিখুন"),
  couponCode: z.string().trim().max(30),
});

/** Sends an offer SMS to many customers. Sending happens after the reply, one by one, and is counted. */
export async function sendPromoSms(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("sms");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const t = await getT();
  const parsed = promoSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;
  if (!rateLimit(`promo-sms:${admin.id}`, 3, 60 * 60 * 1000)) return { ok: false, message: t("Too many sends this hour. Try again later.", "এক ঘণ্টায় অনেকবার পাঠানো হয়েছে, পরে চেষ্টা করুন।") };
  const settings = await getSmsSettings();
  if (!smsReady(settings)) return { ok: false, message: t("SMS is not connected (Messages & SMS)", "SMS সংযোগ নেই (মেসেজ ও SMS)") };
  if (d.couponCode && !(await prisma.coupon.findFirst({ where: { code: d.couponCode.toUpperCase(), isActive: true }, select: { id: true } }))) {
    return { ok: false, message: t("That coupon is not active", "এই কুপনটি চালু নেই") };
  }
  const people = await audienceOf(d.audience);
  if (!people.length) return { ok: false, message: t("No customers in this group", "এই দলে কোনো কাস্টমার নেই") };

  const row = await prisma.promoSms.create({ data: { message: d.message, audience: d.audience, couponCode: d.couponCode.toUpperCase() || null, total: people.length, createdBy: admin.name } });
  await logActivity(admin, { action: "sms.promo", section: "sms", summary: `${people.length} জন কাস্টমারকে অফার SMS পাঠানো শুরু করেছেন` });
  after(async () => {
    let sent = 0;
    let failed = 0;
    for (const p of people) {
      const text = renderMessage(d.message, { name: p.name, code: d.couponCode.toUpperCase() });
      const r = await sendSms(p.phone, text, "promo", { settings });
      if (r.ok) sent++;
      else failed++;
      // Keep the counts fresh for the admin screen every 20 messages
      if ((sent + failed) % 20 === 0) await prisma.promoSms.update({ where: { id: row.id }, data: { sent, failed } }).catch(() => {});
    }
    await prisma.promoSms.update({ where: { id: row.id }, data: { sent, failed } }).catch(() => {});
  });
  refresh();
  return { ok: true, message: t(`Sending to ${people.length} customers…`, `${people.length} জন কাস্টমারকে পাঠানো হচ্ছে…`) };
}
