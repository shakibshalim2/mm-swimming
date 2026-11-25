import "server-only";
import { prisma } from "@/lib/db";
import { decryptSecret, maskSecret } from "@/lib/secrets";
import { absoluteUrl } from "@/lib/seo";

/**
 * SMS through BulkSMSBD (https://bulksmsbd.com/bulksms-api-bangladesh.php).
 * Send: POST https://bulksmsbd.net/api/smsapi  api_key, senderid, number (8801XXXXXXXXX), message, type=text
 * Response code 202 = submitted. Balance: https://bulksmsbd.net/api/getBalanceApi?api_key=…
 * The API key is entered in Admin → SMS and stored encrypted.
 */

const API = "https://bulksmsbd.net/api";

export type SmsKind = "order" | "delivered" | "otp" | "test";

export const SMS_DEFAULTS = {
  order: "{name}, অর্ডার {order} পেয়েছি। মোট ৳{total}। আপডেট: {link}",
  delivered: "অর্ডার {order} ডেলিভারি হয়েছে। ধন্যবাদ! রিভিউ দিন: {link}",
  otp: "MM Swimming লগইন কোড: {code}। ৫ মিনিট কাজ করবে। এই কোড কাউকে দেবেন না।",
} as const;

/** Meaning of BulkSMSBD response codes, in Bangla for the admin SMS log. */
const CODES: Record<number, string> = {
  1002: "Sender ID ভুল বা বন্ধ",
  1003: "সব তথ্য দেওয়া হয়নি",
  1005: "BulkSMSBD-এর ভেতরের সমস্যা",
  1006: "ব্যালেন্সের মেয়াদ নেই",
  1007: "ব্যালেন্স শেষ — রিচার্জ করুন",
  1011: "API key ভুল (User ID পাওয়া যায়নি)",
  1012: "Masking SMS বাংলায় পাঠাতে হবে",
  1013: "এই API key-তে Sender ID-র gateway নেই",
  1018: "BulkSMSBD অ্যাকাউন্ট বন্ধ",
  1031: "BulkSMSBD অ্যাকাউন্ট ভেরিফাই হয়নি",
  1032: "সার্ভারের IP BulkSMSBD-তে whitelist করা নেই",
};

export type SmsSettings = {
  apiKey: string | null;
  senderId: string | null;
  enabled: boolean;
  orderEnabled: boolean;
  orderTemplate: string;
  deliveredEnabled: boolean;
  deliveredTemplate: string;
  otpTemplate: string;
};

export async function getSmsSettings(): Promise<SmsSettings> {
  const r = await prisma.siteSetting.findUnique({
    where: { id: 1 },
    select: {
      smsApiKeyEnc: true,
      smsSenderId: true,
      smsEnabled: true,
      smsOrderEnabled: true,
      smsOrderTemplate: true,
      smsDeliveredEnabled: true,
      smsDeliveredTemplate: true,
      smsOtpTemplate: true,
    },
  });
  return {
    apiKey: decryptSecret(r?.smsApiKeyEnc),
    senderId: r?.smsSenderId || null,
    enabled: r?.smsEnabled ?? false,
    orderEnabled: r?.smsOrderEnabled ?? true,
    orderTemplate: r?.smsOrderTemplate || SMS_DEFAULTS.order,
    deliveredEnabled: r?.smsDeliveredEnabled ?? true,
    deliveredTemplate: r?.smsDeliveredTemplate || SMS_DEFAULTS.delivered,
    otpTemplate: r?.smsOtpTemplate || SMS_DEFAULTS.otp,
  };
}

/** SMS can go out: switched on and both API key and sender ID saved. */
export const smsReady = (s: SmsSettings) => s.enabled && !!s.apiKey && !!s.senderId;

export async function getSmsStatus() {
  const s = await getSmsSettings();
  return { ...s, apiKey: maskSecret(s.apiKey), hasKey: !!s.apiKey, ready: smsReady(s) };
}

/** Fills {name} {order} {total} {link} {code}; unknown placeholders are left as typed. */
export function fillTemplate(template: string, values: Record<string, string | number>): string {
  return template.replace(/\{(\w+)\}/g, (m, k: string) => (k in values ? String(values[k]) : m)).slice(0, 640);
}

/** 01XXXXXXXXX → 8801XXXXXXXXX (the format BulkSMSBD expects). */
const toIntl = (phone: string) => `88${phone}`;

async function call(path: string, body: Record<string, string>): Promise<unknown> {
  const res = await fetch(`${API}/${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/x-www-form-urlencoded", Accept: "application/json" },
    body: new URLSearchParams(body),
    signal: AbortSignal.timeout(12_000),
    cache: "no-store",
  });
  const text = await res.text();
  try {
    return JSON.parse(text);
  } catch {
    return { raw: text.slice(0, 200), httpStatus: res.status };
  }
}

/** Reads response_code from whatever shape BulkSMSBD returns. */
function codeOf(data: unknown): number | null {
  if (data && typeof data === "object" && "response_code" in data) {
    const n = Number((data as { response_code: unknown }).response_code);
    return Number.isFinite(n) ? n : null;
  }
  return null;
}

export type SmsResult = { ok: true } | { ok: false; error: string };

/** Sends one SMS and writes it to the SMS log. Never throws. */
export async function sendSms(phone: string, message: string, kind: SmsKind, opts: { orderId?: number; settings?: SmsSettings } = {}): Promise<SmsResult> {
  const s = opts.settings ?? (await getSmsSettings());
  let result: SmsResult;
  if (!s.apiKey || !s.senderId) result = { ok: false, error: "SMS API key বা Sender ID দেওয়া নেই" };
  else if (!s.enabled && kind !== "test") result = { ok: false, error: "SMS বন্ধ আছে" };
  else {
    try {
      const data = await call("smsapi", { api_key: s.apiKey, senderid: s.senderId, number: toIntl(phone), message, type: "text" });
      const code = codeOf(data);
      result = code === 202 ? { ok: true } : { ok: false, error: code ? (CODES[code] ?? `BulkSMSBD code ${code}`) : "BulkSMSBD থেকে অচেনা উত্তর" };
    } catch (e) {
      result = { ok: false, error: e instanceof Error && e.name === "TimeoutError" ? "BulkSMSBD সাড়া দেয়নি (timeout)" : "BulkSMSBD-তে যোগাযোগ করা যায়নি" };
    }
  }
  // Never store a login code in the log
  const logged = kind === "otp" ? message.replace(/\d{6}/g, "••••••") : message;
  await prisma.smsLog
    .create({ data: { phone, kind, message: logged, ok: result.ok, error: result.ok ? null : result.error, orderId: opts.orderId ?? null } })
    .catch(() => {});
  return result;
}

/** Remaining BulkSMSBD balance, or an error message. */
export async function getSmsBalance(): Promise<{ ok: true; balance: string } | { ok: false; error: string }> {
  const s = await getSmsSettings();
  if (!s.apiKey) return { ok: false, error: "API key দেওয়া নেই" };
  try {
    const data = await call("getBalanceApi", { api_key: s.apiKey });
    const code = codeOf(data);
    if (code && code !== 202) return { ok: false, error: CODES[code] ?? `BulkSMSBD code ${code}` };
    const balance = data && typeof data === "object" && "balance" in data ? String((data as { balance: unknown }).balance) : null;
    return balance ? { ok: true, balance } : { ok: false, error: "ব্যালেন্স পড়া যায়নি" };
  } catch {
    return { ok: false, error: "BulkSMSBD-তে যোগাযোগ করা যায়নি" };
  }
}

const firstName = (name: string) => name.trim().split(/\s+/)[0] || name;

/** Order received SMS, once per order (claimed atomically so retries never double-send). */
export async function sendOrderPlacedSms(orderId: number): Promise<void> {
  const s = await getSmsSettings();
  if (!smsReady(s) || !s.orderEnabled) return;
  const claimed = await prisma.order.updateMany({ where: { id: orderId, placedSmsAt: null }, data: { placedSmsAt: new Date() } });
  if (!claimed.count) return;
  const o = await prisma.order.findUnique({ where: { id: orderId }, select: { customerName: true, orderNumber: true, total: true, phone: true } });
  if (!o) return;
  const text = fillTemplate(s.orderTemplate, { name: firstName(o.customerName), order: o.orderNumber, total: o.total.toLocaleString("en-IN"), link: absoluteUrl("/account") });
  await sendSms(o.phone, text, "order", { orderId, settings: s });
}

/** "Delivered — please review" SMS for orders that are now DELIVERED and haven't had it yet. */
export async function sendDeliveredSms(orderIds: number[]): Promise<void> {
  if (!orderIds.length) return;
  const s = await getSmsSettings();
  if (!smsReady(s) || !s.deliveredEnabled) return;
  const orders = await prisma.order.findMany({
    where: { id: { in: orderIds }, status: "DELIVERED", deliveredSmsAt: null },
    select: { id: true, customerName: true, orderNumber: true, total: true, phone: true },
  });
  for (const o of orders) {
    const claimed = await prisma.order.updateMany({ where: { id: o.id, deliveredSmsAt: null }, data: { deliveredSmsAt: new Date() } });
    if (!claimed.count) continue;
    const text = fillTemplate(s.deliveredTemplate, { name: firstName(o.customerName), order: o.orderNumber, total: o.total.toLocaleString("en-IN"), link: absoluteUrl("/account") });
    await sendSms(o.phone, text, "delivered", { orderId: o.id, settings: s });
  }
}
