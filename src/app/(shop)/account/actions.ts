"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import {
  createCustomerSession,
  deleteCustomerSession,
  ensureCustomer,
  getCurrentCustomer,
  hashOtp,
  newOtpCode,
  OTP_MAX_ATTEMPTS,
  OTP_TTL_MS,
  otpMatches,
} from "@/lib/customer-auth";
import { prisma } from "@/lib/db";
import { normalizeBdPhone } from "@/lib/format";
import { clearFailures, clientIp, rateLimit, recordFailure, tooManyFailures } from "@/lib/rate-limit";
import { fillTemplate, getSmsSettings, sendSms, smsReady } from "@/lib/sms";
import { cleanText } from "@/lib/validation";

type Result = { ok: true; message?: string } | { ok: false; error: string };

const RESEND_WAIT_MS = 60_000;
const HOUR = 60 * 60 * 1000;

/** Step 1: send a 6-digit login code to a phone number that has ordered before. */
export async function requestLoginCode(input: unknown): Promise<Result> {
  const phone = normalizeBdPhone(String((input as { phone?: unknown })?.phone ?? ""));
  if (!phone) return { ok: false, error: "সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)" };

  const ip = await clientIp();
  if (!rateLimit(`otp-ip:${ip}`, 8, HOUR)) return { ok: false, error: "অনেকবার চেষ্টা করা হয়েছে। এক ঘণ্টা পর আবার চেষ্টা করুন।" };

  const known =
    (await prisma.customer.findUnique({ where: { phone }, select: { id: true } })) ??
    (await prisma.order.findFirst({ where: { phone }, select: { id: true } }));
  if (!known) return { ok: false, error: "এই নম্বরে কোনো অর্ডার পাওয়া যায়নি। প্রথম অর্ডার দিলেই অ্যাকাউন্ট নিজে থেকে তৈরি হয়ে যাবে।" };

  const recent = await prisma.loginOtp.findMany({
    where: { phone, createdAt: { gt: new Date(Date.now() - HOUR) } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true },
  });
  const waitMs = recent[0] ? RESEND_WAIT_MS - (Date.now() - recent[0].createdAt.getTime()) : 0;
  if (waitMs > 0) return { ok: false, error: `${Math.ceil(waitMs / 1000)} সেকেন্ড পর আবার কোড চাইতে পারবেন।` };
  if (recent.length >= 5) return { ok: false, error: "এই নম্বরে অনেকবার কোড পাঠানো হয়েছে। এক ঘণ্টা পর চেষ্টা করুন।" };

  const sms = await getSmsSettings();
  const dev = process.env.NODE_ENV !== "production";
  if (!smsReady(sms) && !dev) return { ok: false, error: "এখন লগইন বন্ধ আছে। অর্ডারের খবর জানতে আমাদের কল করুন।" };

  const code = newOtpCode();
  // Older unused codes stop working as soon as a new one is sent
  await prisma.loginOtp.updateMany({ where: { phone, usedAt: null }, data: { usedAt: new Date() } });
  await prisma.loginOtp.create({ data: { phone, codeHash: hashOtp(phone, code), expiresAt: new Date(Date.now() + OTP_TTL_MS) } });

  if (smsReady(sms)) {
    const sent = await sendSms(phone, fillTemplate(sms.otpTemplate, { code }), "otp", { settings: sms });
    if (!sent.ok) return { ok: false, error: "SMS পাঠানো যায়নি। একটু পর আবার চেষ্টা করুন অথবা আমাদের কল করুন।" };
    return { ok: true, message: "আপনার নম্বরে ৬ সংখ্যার কোড পাঠানো হয়েছে।" };
  }
  // Local development without an SMS key: show the code on the server console only
  console.info(`[dev] login code for ${phone}: ${code}`);
  return { ok: true, message: "SMS key নেই (development) — কোডটি সার্ভার কনসোলে দেখুন।" };
}

const verifySchema = z.object({ phone: z.string().max(20), code: z.string().trim().regex(/^\d{6}$/, "৬ সংখ্যার কোড দিন") });

/** Step 2: check the code and log in (the account is created here for older customers). */
export async function verifyLoginCode(input: unknown): Promise<Result> {
  const parsed = verifySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "কোড দিন" };
  const phone = normalizeBdPhone(parsed.data.phone);
  if (!phone) return { ok: false, error: "সঠিক মোবাইল নম্বর দিন" };

  const ipKey = `otp-verify:${await clientIp()}`;
  if (tooManyFailures(ipKey, 20)) return { ok: false, error: "অনেকবার ভুল কোড দেওয়া হয়েছে। পরে আবার চেষ্টা করুন।" };

  const otp = await prisma.loginOtp.findFirst({
    where: { phone, usedAt: null, expiresAt: { gt: new Date() } },
    orderBy: { createdAt: "desc" },
  });
  if (!otp || otp.attempts >= OTP_MAX_ATTEMPTS) return { ok: false, error: "কোডের মেয়াদ শেষ। আবার কোড নিন।" };

  // Count the try first, so parallel guesses can't go past the limit
  const counted = await prisma.loginOtp.updateMany({ where: { id: otp.id, usedAt: null, attempts: { lt: OTP_MAX_ATTEMPTS } }, data: { attempts: { increment: 1 } } });
  if (!counted.count) return { ok: false, error: "কোডের মেয়াদ শেষ। আবার কোড নিন।" };

  if (!otpMatches(phone, parsed.data.code, otp.codeHash)) {
    recordFailure(ipKey, HOUR);
    const left = OTP_MAX_ATTEMPTS - otp.attempts - 1;
    return { ok: false, error: left > 0 ? `কোড মেলেনি। আর ${left} বার চেষ্টা করতে পারবেন।` : "কোড মেলেনি। আবার নতুন কোড নিন।" };
  }
  const used = await prisma.loginOtp.updateMany({ where: { id: otp.id, usedAt: null }, data: { usedAt: new Date() } });
  if (!used.count) return { ok: false, error: "কোডের মেয়াদ শেষ। আবার কোড নিন।" };
  clearFailures(ipKey);

  let customer = await prisma.customer.findUnique({ where: { phone } });
  if (!customer) {
    const last = await prisma.order.findFirst({ where: { phone }, orderBy: { createdAt: "desc" }, select: { customerName: true } });
    customer = await ensureCustomer(phone, last?.customerName ?? "Customer");
  }
  await prisma.customer.update({ where: { id: customer.id }, data: { lastLoginAt: new Date() } });
  await createCustomerSession(customer.id, customer.sessionVersion);
  return { ok: true };
}

export async function logoutCustomer(): Promise<void> {
  await deleteCustomerSession();
  refresh();
}

const reviewSchema = z.object({
  orderItemId: z.number().int().positive(),
  rating: z.number().int().min(1, "স্টার দিন").max(5),
  text: z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(5, "অন্তত কয়েকটি শব্দ লিখুন").max(1000, "রিভিউ ১০০০ অক্ষরের মধ্যে লিখুন")),
});

/** A delivered product's review. It shows on the website after the shop approves it. */
export async function submitReview(input: unknown): Promise<Result> {
  const customer = await getCurrentCustomer();
  if (!customer) return { ok: false, error: "আবার লগইন করুন" };
  if (!rateLimit(`review:${customer.id}`, 20, HOUR)) return { ok: false, error: "একটু পর আবার চেষ্টা করুন" };
  const parsed = reviewSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0]?.message ?? "তথ্য ঠিক নেই" };
  const d = parsed.data;

  const item = await prisma.orderItem.findUnique({
    where: { id: d.orderItemId },
    select: { productId: true, order: { select: { phone: true, status: true } }, review: { select: { id: true } } },
  });
  // Only the buyer, only after delivery, only once per order line
  if (!item || item.order.phone !== customer.phone) return { ok: false, error: "অর্ডার পাওয়া যায়নি" };
  if (item.order.status !== "DELIVERED") return { ok: false, error: "ডেলিভারি হওয়ার পর রিভিউ দিতে পারবেন" };
  if (!item.productId) return { ok: false, error: "এই প্রোডাক্টটি এখন আর নেই" };
  if (item.review) return { ok: false, error: "এই প্রোডাক্টের রিভিউ আগেই দিয়েছেন" };

  try {
    await prisma.productReview.create({
      data: { productId: item.productId, customerId: customer.id, orderItemId: d.orderItemId, rating: d.rating, text: d.text },
    });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { ok: false, error: "এই প্রোডাক্টের রিভিউ আগেই দিয়েছেন" };
    throw e;
  }
  updateTag("reviews");
  refresh();
  return { ok: true, message: "ধন্যবাদ! রিভিউ যাচাইয়ের পর ওয়েবসাইটে দেখাবে।" };
}
