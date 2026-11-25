"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { faqGroups } from "@/config/faqs";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import type { ActionResult } from "./orders";

const schema = z.object({
  id: z.number().int().positive().nullable(),
  group: z.enum(faqGroups.map((g) => g.id) as [string, ...string[]], { message: "বিষয় বাছুন" }),
  question: z.string().trim().min(5, "প্রশ্ন লিখুন").max(200, "প্রশ্ন ২০০ অক্ষরের মধ্যে"),
  answer: z.string().trim().min(5, "উত্তর লিখুন").max(1500, "উত্তর ১৫০০ অক্ষরের মধ্যে"),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(1000),
});

function done(message: string): ActionResult {
  updateTag(TAGS.pages);
  refresh();
  return { ok: true, message };
}

export async function saveFaq(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("pages");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, ...data } = parsed.data;
  if (id) await prisma.faq.update({ where: { id }, data });
  else await prisma.faq.create({ data });
  await logActivity(admin, { action: id ? "pages.faq_edit" : "pages.faq_add", section: "pages", summary: `FAQ ${id ? "এডিট" : "যোগ"}: ${data.question.slice(0, 80)}` });
  return done(id ? "প্রশ্ন আপডেট হয়েছে" : "প্রশ্ন যোগ হয়েছে");
}

export async function deleteFaq(id: unknown): Promise<ActionResult> {
  const admin = await requirePermission("pages", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = z.number().int().positive().safeParse(id);
  if (!parsed.success) return { ok: false, message: "প্রশ্ন পাওয়া যায়নি" };
  const f = await prisma.faq.delete({ where: { id: parsed.data } }).catch(() => null);
  if (!f) return { ok: false, message: "প্রশ্ন পাওয়া যায়নি" };
  await logActivity(admin, { action: "pages.faq_delete", section: "pages", summary: `FAQ ডিলিট: ${f.question.slice(0, 80)}` });
  return done("প্রশ্ন ডিলিট হয়েছে");
}
