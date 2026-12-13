"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getT } from "@/lib/admin-lang";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ORDER_MESSAGE_EVENTS, ORDER_MESSAGE_INFO } from "@/lib/order-messages/config";
import { sendOrderMessage } from "@/lib/order-messages/send";
import { getSmsSettings, smsReady } from "@/lib/sms";
import type { ActionResult } from "./orders";

const eventSchema = z.enum(ORDER_MESSAGE_EVENTS);

/** Sends one step's SMS again for an order (e.g. the customer did not get it). */
export async function resendOrderMessage(orderId: unknown, event: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const t = await getT();
  const id = z.number().int().positive().safeParse(orderId);
  const ev = eventSchema.safeParse(event);
  if (!id.success || !ev.success) return { ok: false, message: t("Invalid request", "ভুল অনুরোধ") };
  if (!smsReady(await getSmsSettings())) return { ok: false, message: t("SMS is not connected (Admin → Messages & SMS)", "SMS সংযোগ নেই (Admin → মেসেজ ও SMS)") };
  const order = await prisma.order.findUnique({ where: { id: id.data }, select: { orderNumber: true } });
  if (!order) return { ok: false, message: t("Order not found", "অর্ডার পাওয়া যায়নি") };

  const before = await prisma.smsLog.count({ where: { orderId: id.data } });
  await sendOrderMessage(id.data, ev.data, { force: true });
  const last = await prisma.smsLog.findFirst({ where: { orderId: id.data }, orderBy: { id: "desc" }, select: { ok: true, error: true } });
  await logActivity(admin, { action: "order.sms_resend", section: "orders", entityId: order.orderNumber, summary: `${order.orderNumber}: "${ORDER_MESSAGE_INFO[ev.data].label.bn}" SMS আবার পাঠিয়েছেন` });
  refresh();
  if (!last || (await prisma.smsLog.count({ where: { orderId: id.data } })) === before) return { ok: false, message: t("Nothing was sent", "কিছু পাঠানো হয়নি") };
  return last.ok ? { ok: true, message: t("SMS sent", "SMS পাঠানো হয়েছে") } : { ok: false, message: last.error ?? t("SMS failed", "SMS যায়নি") };
}

const templateSchema = z.object({
  event: eventSchema,
  enabled: z.boolean(),
  body: z.string().trim().min(5, "মেসেজ লিখুন").max(600, "মেসেজ ৬০০ অক্ষরের মধ্যে লিখুন"),
});

/** Saves the text and on/off of one order step's SMS. */
export async function saveMessageTemplate(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("sms");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const t = await getT();
  const parsed = templateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;
  await prisma.messageTemplate.upsert({ where: { event: d.event }, update: { enabled: d.enabled, body: d.body }, create: d });
  await logActivity(admin, {
    action: "sms.template",
    section: "settings",
    summary: `"${ORDER_MESSAGE_INFO[d.event].label.bn}" SMS ${d.enabled ? "চালু" : "বন্ধ"} ও লেখা সেভ করেছেন`,
  });
  refresh();
  return { ok: true, message: t("Message saved", "মেসেজ সেভ হয়েছে") };
}
