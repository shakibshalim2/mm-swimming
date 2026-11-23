"use server";

import { z } from "zod";
import { services } from "@/config/site";
import { prisma } from "@/lib/db";
import { normalizeBdPhone } from "@/lib/format";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { cleanText } from "@/lib/validation";

const text = (max: number, message: string) => z.string().transform(cleanText).pipe(z.string().max(max, message));

const inquirySchema = z.object({
  name: z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(2, "নাম লিখুন").max(100, "নাম অনেক বড়").refine((v) => /\p{L}/u.test(v), "সঠিক নাম লিখুন")),
  phone: z
    .string()
    .trim()
    .max(30)
    .refine((v) => normalizeBdPhone(v) !== null, "সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)"),
  email: z.union([z.literal(""), z.email("সঠিক ইমেইল দিন").max(150)]),
  service: z.union([z.literal(""), z.literal("Other"), z.enum(services.map((s) => s.title) as [string, ...string[]])]),
  location: text(150, "লোকেশন অনেক বড়"),
  message: z
    .string()
    .transform(cleanText)
    .pipe(z.string().min(10, "আপনার প্রয়োজন সম্পর্কে একটু বিস্তারিত লিখুন (কমপক্ষে ১০ অক্ষর)").max(1500, "মেসেজ অনেক বড়")),
  website: z.string().max(0, "পাঠানো যায়নি"),
});

export type InquiryInput = z.input<typeof inquirySchema>;
export type InquiryResult = { ok: true } | { ok: false; error: string };

/** Service / quotation request from the contact page. */
export async function submitInquiry(input: unknown): Promise<InquiryResult> {
  if (!rateLimit(`inquiry:${await clientIp()}`, 3, 10 * 60 * 1000)) {
    return { ok: false, error: "অনেকবার পাঠানো হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা সরাসরি কল করুন।" };
  }
  const parsed = inquirySchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };
  const d = parsed.data;

  await prisma.inquiry.create({
    data: {
      name: d.name,
      phone: normalizeBdPhone(d.phone)!,
      email: d.email || null,
      service: d.service || null,
      location: d.location || null,
      message: d.message,
    },
  });
  return { ok: true };
}
