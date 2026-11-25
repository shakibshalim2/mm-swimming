"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import type { ActionResult } from "./orders";

const schema = z.object({
  id: z.number().int().positive().nullable(),
  name: z.string().trim().min(2, "নাম লিখুন").max(80, "নাম ৮০ অক্ষরের মধ্যে"),
  place: z.string().trim().max(80, "জায়গা ৮০ অক্ষরের মধ্যে"),
  text: z.string().trim().min(10, "রিভিউ লিখুন (কমপক্ষে ১০ অক্ষর)").max(600, "রিভিউ ৬০০ অক্ষরের মধ্যে"),
  rating: z.number().int().min(1).max(5),
  photo: z.string().regex(/^\/uploads\/gallery\/[\w.-]+\.webp$/, "ছবি আবার আপলোড করুন").nullable(),
  isActive: z.boolean(),
  sortOrder: z.number().int().min(0).max(10000),
});

function done(message: string): ActionResult {
  updateTag(TAGS.pages);
  refresh();
  return { ok: true, message };
}

export async function saveTestimonial(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("pages");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, ...d } = parsed.data;
  const data = { ...d, place: d.place || null };
  if (id) await prisma.testimonial.update({ where: { id }, data });
  else await prisma.testimonial.create({ data });
  await logActivity(admin, { action: id ? "pages.review_edit" : "pages.review_add", section: "pages", summary: `রিভিউ ${id ? "এডিট" : "যোগ"} করেছেন: ${d.name}` });
  return done(id ? "রিভিউ আপডেট হয়েছে" : "রিভিউ যোগ হয়েছে");
}

export async function deleteTestimonial(id: unknown): Promise<ActionResult> {
  const admin = await requirePermission("pages", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = z.number().int().positive().safeParse(id);
  if (!parsed.success) return { ok: false, message: "রিভিউ পাওয়া যায়নি" };
  const t = await prisma.testimonial.delete({ where: { id: parsed.data } }).catch(() => null);
  if (!t) return { ok: false, message: "রিভিউ পাওয়া যায়নি" };
  await logActivity(admin, { action: "pages.review_delete", section: "pages", summary: `রিভিউ ডিলিট করেছেন: ${t.name}` });
  return done("রিভিউ ডিলিট হয়েছে");
}
