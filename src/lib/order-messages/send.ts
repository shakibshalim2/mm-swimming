import "server-only";
import { site } from "@/config/site";
import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/seo";
import { getSmsSettings, sendSms, smsReady, type SmsSettings } from "@/lib/sms";
import { ORDER_MESSAGE_EVENTS, ORDER_MESSAGE_INFO, renderMessage, type MessageValues, type OrderMessageEvent } from "./config";

/** The two messages that existed before per-step templates keep the text saved in Admin → SMS back then. */
function legacyDefault(event: OrderMessageEvent, s: SmsSettings) {
  if (event === "ORDER_PLACED") return { enabled: s.orderEnabled, body: s.orderTemplate };
  if (event === "ORDER_DELIVERED") return { enabled: s.deliveredEnabled, body: s.deliveredTemplate };
  return { enabled: ORDER_MESSAGE_INFO[event].defaultEnabled, body: ORDER_MESSAGE_INFO[event].defaultBody };
}

export async function getMessageTemplates() {
  const [rows, s] = await Promise.all([prisma.messageTemplate.findMany(), getSmsSettings()]);
  const saved = new Map(rows.map((r) => [r.event, r]));
  return ORDER_MESSAGE_EVENTS.map((event) => {
    const row = saved.get(event);
    const fallback = legacyDefault(event, s);
    return { event, enabled: row?.enabled ?? fallback.enabled, body: row?.body ?? fallback.body };
  });
}

async function loadTemplate(event: OrderMessageEvent, s: SmsSettings) {
  const row = await prisma.messageTemplate.findUnique({ where: { event } });
  return row ?? legacyDefault(event, s);
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;
const money = (n: number) => n.toLocaleString("en-IN");

async function buildValues(orderId: number): Promise<{ phone: string; values: MessageValues } | null> {
  const [o, settings, refund] = await Promise.all([
    prisma.order.findUnique({
      where: { id: orderId },
      select: { customerName: true, orderNumber: true, total: true, paidAmount: true, phone: true, courier: true, trackingCode: true, consignmentId: true },
    }),
    prisma.siteSetting.findUnique({ where: { id: 1 }, select: { hotline: true } }),
    prisma.orderReturn.findFirst({ where: { orderId, refundStatus: "PAID" }, orderBy: { refundedAt: "desc" }, select: { refundAmount: true } }),
  ]);
  if (!o) return null;
  return {
    phone: o.phone,
    values: {
      name: firstName(o.customerName),
      order: o.orderNumber,
      total: money(o.total),
      due: money(Math.max(0, o.total - o.paidAmount)),
      refund: refund ? money(refund.refundAmount) : "",
      tracking: o.trackingCode || o.consignmentId || "",
      courier: o.courier === "steadfast" ? "Steadfast" : (o.courier ?? ""),
      link: absoluteUrl("/account"),
      track: absoluteUrl("/track-order"),
      hotline: settings?.hotline || site.hotline,
      company: site.shortName,
    },
  };
}

/** The text the customer would get for this step ("" when that message is switched off). Used by the WhatsApp button. */
export async function renderOrderMessage(orderId: number, event: OrderMessageEvent) {
  const s = await getSmsSettings();
  const template = await loadTemplate(event, s);
  const built = await buildValues(orderId);
  return built && template.enabled ? renderMessage(template.body, built.values) : "";
}

/** Old one-time flags for these two messages: claiming them stops a webhook retry from sending twice. */
const CLAIM: Partial<Record<OrderMessageEvent, "placedSmsAt" | "deliveredSmsAt">> = {
  ORDER_PLACED: "placedSmsAt",
  ORDER_DELIVERED: "deliveredSmsAt",
};

/**
 * Sends one step's SMS and logs it. Never throws: a messaging problem must not undo an order change.
 * Each step goes out once per order, unless an admin presses Resend (force). Refunds can repeat.
 * Without an SMS key nothing is sent or logged (the order page says SMS is not connected).
 */
export async function sendOrderMessage(orderId: number, event: OrderMessageEvent, { force = false, repeat = false } = {}) {
  try {
    const s = await getSmsSettings();
    if (!smsReady(s)) return;
    const template = await loadTemplate(event, s);
    if (!template.enabled && !force) return;

    if (!force && !repeat) {
      const claim = CLAIM[event];
      if (claim) {
        const claimed = await prisma.order.updateMany({ where: { id: orderId, [claim]: null }, data: { [claim]: new Date() } });
        if (!claimed.count) return;
      } else if (await prisma.smsLog.findFirst({ where: { orderId, kind: event }, select: { id: true } })) {
        return;
      }
    }

    const built = await buildValues(orderId);
    if (!built) return;
    await sendSms(built.phone, renderMessage(template.body, built.values), event, { orderId, settings: s });
  } catch (e) {
    console.error("order message failed", event, e instanceof Error ? e.message : e);
  }
}

/** Every step's text for one order (for the WhatsApp buttons on the order page); switched-off steps are "". */
export async function orderMessagePreviews(orderId: number): Promise<Partial<Record<OrderMessageEvent, string>>> {
  const [templates, built] = await Promise.all([getMessageTemplates(), buildValues(orderId)]);
  if (!built) return {};
  return Object.fromEntries(templates.map((t) => [t.event, renderMessage(t.body, built.values)]));
}
