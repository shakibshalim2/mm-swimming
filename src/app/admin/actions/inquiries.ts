"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { InquiryStatus } from "@/generated/prisma/enums";
import { listNames, logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { ActionResult } from "./orders";

const ids = z.array(z.number().int().positive()).min(1, "কিছু সিলেক্ট করা হয়নি").max(500);

export async function setInquiryStatus(input: unknown, status: unknown): Promise<ActionResult> {
  const admin = await requirePermission("inquiries");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const list = ids.safeParse(input);
  const st = z.enum(InquiryStatus).safeParse(status);
  if (!list.success || !st.success) return { ok: false, message: "Invalid request" };
  const who = await prisma.inquiry.findMany({ where: { id: { in: list.data } }, select: { name: true, phone: true } });
  const { count } = await prisma.inquiry.updateMany({ where: { id: { in: list.data } }, data: { status: st.data } });
  await logActivity(admin, {
    action: "inquiry.status",
    section: "inquiries",
    summary: `${count} টি inquiry ${st.data} করেছেন: ${listNames(who.map((w) => w.name))}`,
    details: { status: st.data, inquiries: who },
  });
  refresh();
  return { ok: true, message: `${count} টি inquiry আপডেট হয়েছে` };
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
  return { ok: true, message: "নোট সেভ হয়েছে" };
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
  return { ok: true, message: `${count} টি inquiry ডিলিট হয়েছে` };
}
