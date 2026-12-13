"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { InquiryStatus } from "@/generated/prisma/enums";
import { listNames, logActivity } from "@/lib/activity";
import { getT } from "@/lib/admin-lang";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { normalizeBdPhone } from "@/lib/format";
import { QUOTE_SOURCES } from "@/lib/quote-status";
import type { ActionResult } from "./orders";

const ids = z.array(z.number().int().positive()).min(1, "কিছু সিলেক্ট করা হয়নি").max(500);

export async function setInquiryStatus(input: unknown, status: unknown): Promise<ActionResult> {
  const admin = await requirePermission("inquiries");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const list = ids.safeParse(input);
  const st = z.enum(InquiryStatus).safeParse(status);
  const t = await getT();
  if (!list.success || !st.success) return { ok: false, message: t("Invalid request", "ভুল অনুরোধ") };
  const who = await prisma.inquiry.findMany({ where: { id: { in: list.data } }, select: { name: true, phone: true } });
  const { count } = await prisma.inquiry.updateMany({ where: { id: { in: list.data } }, data: { status: st.data } });
  await logActivity(admin, {
    action: "inquiry.status",
    section: "inquiries",
    summary: `${count} টি inquiry ${st.data} করেছেন: ${listNames(who.map((w) => w.name))}`,
    details: { status: st.data, inquiries: who },
  });
  refresh();
  return { ok: true, message: t(`${count} updated`, `${count} টি আপডেট হয়েছে`) };
}

export async function saveInquiryNote(id: unknown, note: unknown): Promise<ActionResult> {
  const admin = await requirePermission("inquiries");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const pid = z.number().int().positive().safeParse(id);
  const text = z.string().trim().max(1000, "নোট ১০০০ অক্ষরের মধ্যে লিখুন").safeParse(note);
  if (!pid.success) return { ok: false, message: "Invalid inquiry" };
  if (!text.success) return { ok: false, message: text.error.issues[0].message };
  const before = await prisma.inquiry.findUnique({ where: { id: pid.data }, select: { name: true, adminNote: true } });
  if (!before) return { ok: false, message: "Inquiry পাওয়া যায়নি" };
  await prisma.inquiry.updateMany({ where: { id: pid.data }, data: { adminNote: text.data || null } });
  await logActivity(admin, {
    action: "inquiry.note",
    section: "inquiries",
    entityId: pid.data,
    summary: `${before.name} এর inquiry-তে নোট লিখেছেন`,
    details: { adminNote: [before.adminNote, text.data || null] },
  });
  refresh();
  return { ok: true, message: (await getT())("Note saved", "নোট সেভ হয়েছে") };
}

export async function deleteInquiries(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("inquiries", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const list = ids.safeParse(input);
  if (!list.success) return { ok: false, message: list.error.issues[0].message };
  const doomed = await prisma.inquiry.findMany({ where: { id: { in: list.data } }, select: { name: true, phone: true, message: true } });
  const { count } = await prisma.inquiry.deleteMany({ where: { id: { in: list.data } } });
  await logActivity(admin, {
    action: "inquiry.delete",
    section: "inquiries",
    summary: `${count} টি inquiry ডিলিট করেছেন: ${listNames(doomed.map((x) => x.name))}`,
    details: { inquiries: doomed },
  });
  refresh();
  return { ok: true, message: (await getT())(`${count} deleted`, `${count} টি ডিলিট হয়েছে`) };
}

const quoteSchema = z.object({
  id: z.number().int().positive().nullable(),
  name: z.string().trim().min(2, "নাম লিখুন").max(100, "নাম অনেক বড়"),
  phone: z.string().trim().refine((v) => normalizeBdPhone(v) !== null, "সঠিক মোবাইল নম্বর দিন"),
  email: z.union([z.literal(""), z.email("সঠিক ইমেইল দিন").max(150)]),
  company: z.string().trim().max(150, "প্রতিষ্ঠানের নাম অনেক বড়"),
  service: z.string().trim().max(100, "কাজের ধরন অনেক বড়"),
  location: z.string().trim().max(150, "জায়গা অনেক বড়"),
  message: z.string().trim().min(3, "কী লাগবে লিখুন").max(3000, "লেখা অনেক বড়"),
  source: z.enum(QUOTE_SOURCES),
  quoteAmount: z.number().int().min(0).max(2_000_000_000).nullable(),
  quoteValidUntil: z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "সঠিক তারিখ দিন")]),
  quoteLink: z.union([z.literal(""), z.url({ protocol: /^https?$/, error: "সঠিক লিংক দিন (https://...)" }).max(500)]),
});

/** Adds a quotation request taken by phone / office, or saves the quote details of any request. */
export async function saveQuotation(input: unknown): Promise<ActionResult & { id?: number }> {
  const admin = await requirePermission("inquiries");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const t = await getT();
  const parsed = quoteSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;
  const data = {
    name: d.name,
    phone: normalizeBdPhone(d.phone)!,
    email: d.email || null,
    company: d.company || null,
    service: d.service || null,
    location: d.location || null,
    message: d.message,
    source: d.source,
    quoteAmount: d.quoteAmount,
    quoteValidUntil: d.quoteValidUntil ? new Date(`${d.quoteValidUntil}T23:59:59+06:00`) : null,
    quoteLink: d.quoteLink || null,
  };
  if (d.id) {
    const before = await prisma.inquiry.findUnique({ where: { id: d.id }, select: { status: true } });
    if (!before) return { ok: false, message: t("Not found", "পাওয়া যায়নি") };
    // Entering a price moves a new / under-review request to "Quote sent"
    const status = d.quoteAmount && (before.status === "NEW" || before.status === "CONTACTED") ? "QUOTED" : undefined;
    await prisma.inquiry.update({ where: { id: d.id }, data: { ...data, ...(status ? { status } : {}) } });
    await logActivity(admin, { action: "inquiry.quote", section: "inquiries", entityId: d.id, summary: `${d.name}-এর কোটেশন আপডেট করেছেন${d.quoteAmount ? ` (৳${d.quoteAmount})` : ""}` });
    refresh();
    return { ok: true, message: t("Quotation saved", "কোটেশন সেভ হয়েছে"), id: d.id };
  }
  const row = await prisma.inquiry.create({ data: { ...data, status: d.quoteAmount ? "QUOTED" : "NEW" } });
  await logActivity(admin, { action: "inquiry.create", section: "inquiries", entityId: row.id, summary: `নতুন কোটেশন অনুরোধ যোগ করেছেন: ${d.name}${d.company ? ` (${d.company})` : ""}` });
  refresh();
  return { ok: true, message: t("Quotation request added", "কোটেশন অনুরোধ যোগ হয়েছে"), id: row.id };
}
