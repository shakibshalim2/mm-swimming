"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { normalizeBdPhone } from "@/lib/format";
import { rateLimit } from "@/lib/rate-limit";
import { encryptSecret } from "@/lib/secrets";
import { getSmsBalance, sendSms } from "@/lib/sms";
import type { ActionResult } from "./orders";

const configSchema = z.object({
  // Empty = keep the saved key
  apiKey: z
    .string()
    .trim()
    .max(200, "API key অনেক বড়")
    .refine((v) => v === "" || /^[A-Za-z0-9_-]{8,200}$/.test(v), "API key সঠিক নয় (স্পেস ছাড়া কপি করুন)"),
  senderId: z
    .string()
    .trim()
    .min(3, "Sender ID দিন")
    .max(20, "Sender ID অনেক বড়")
    .regex(/^[A-Za-z0-9 ._-]+$/, "Sender ID-তে শুধু ইংরেজি অক্ষর/সংখ্যা"),
  enabled: z.boolean(),
});

/** BulkSMSBD API key (encrypted), sender ID and the master on/off switch. */
export async function saveSmsConfig(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("sms");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = configSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { apiKey, senderId, enabled } = parsed.data;

  const saved = await prisma.siteSetting.findUnique({ where: { id: 1 }, select: { smsApiKeyEnc: true } });
  if (!apiKey && !saved?.smsApiKeyEnc) return { ok: false, message: "API key দিন" };

  const data = { ...(apiKey ? { smsApiKeyEnc: encryptSecret(apiKey) } : {}), smsSenderId: senderId, smsEnabled: enabled };
  await prisma.siteSetting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  await logActivity(admin, {
    action: "sms.config",
    section: "sms",
    summary: `SMS সেটিং সেভ করেছেন (Sender ${senderId}, ${enabled ? "চালু" : "বন্ধ"}${apiKey ? ", নতুন API key" : ""})`,
  });
  refresh();
  return { ok: true, message: "SMS সেটিং সেভ হয়েছে" };
}

export async function removeSmsKey(): Promise<ActionResult> {
  const admin = await requirePermission("sms");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  await prisma.siteSetting.updateMany({ where: { id: 1 }, data: { smsApiKeyEnc: null, smsEnabled: false } });
  await logActivity(admin, { action: "sms.remove", section: "sms", summary: "SMS API key মুছে দিয়েছেন" });
  refresh();
  return { ok: true, message: "API key মুছে দেওয়া হয়েছে, SMS বন্ধ" };
}

const template = (label: string) => z.string().trim().max(480, `${label} মেসেজ ৪৮০ অক্ষরের মধ্যে লিখুন`);

const templatesSchema = z.object({
  orderEnabled: z.boolean(),
  orderTemplate: template("অর্ডার"),
  deliveredEnabled: z.boolean(),
  deliveredTemplate: template("ডেলিভারি"),
  otpTemplate: template("লগইন কোড").refine((v) => v === "" || v.includes("{code}"), "লগইন কোডের মেসেজে {code} থাকতেই হবে"),
});

/** Message texts; an empty box means the built-in default text. */
export async function saveSmsTemplates(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("sms");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = templatesSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;
  const data = {
    smsOrderEnabled: d.orderEnabled,
    smsOrderTemplate: d.orderTemplate || null,
    smsDeliveredEnabled: d.deliveredEnabled,
    smsDeliveredTemplate: d.deliveredTemplate || null,
    smsOtpTemplate: d.otpTemplate || null,
  };
  await prisma.siteSetting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  await logActivity(admin, { action: "sms.templates", section: "sms", summary: "SMS মেসেজের লেখা আপডেট করেছেন" });
  refresh();
  return { ok: true, message: "মেসেজ সেভ হয়েছে" };
}

/** Sends one test SMS (works even while SMS is switched off, so the key can be checked first). */
export async function sendTestSms(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("sms");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  if (!rateLimit(`sms-test:${admin.id}`, 5, 10 * 60 * 1000)) return { ok: false, message: "একটু পর আবার চেষ্টা করুন" };
  const phone = normalizeBdPhone(String((input as { phone?: unknown })?.phone ?? ""));
  if (!phone) return { ok: false, message: "সঠিক মোবাইল নম্বর দিন" };
  const r = await sendSms(phone, "MM Swimming: টেস্ট SMS সফল হয়েছে।", "test");
  refresh();
  return r.ok ? { ok: true, message: `${phone} নম্বরে টেস্ট SMS পাঠানো হয়েছে` } : { ok: false, message: r.error };
}

export async function checkSmsBalance(): Promise<ActionResult> {
  const admin = await requirePermission("sms");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const r = await getSmsBalance();
  return r.ok ? { ok: true, message: `BulkSMSBD ব্যালেন্স: ৳${r.balance}` } : { ok: false, message: r.error };
}
