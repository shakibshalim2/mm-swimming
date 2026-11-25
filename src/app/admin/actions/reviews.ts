"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { ReviewStatus } from "@/generated/prisma/enums";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { cleanText } from "@/lib/validation";
import type { ActionResult } from "./orders";

const id = z.number().int().positive();

function done(message: string): ActionResult {
  // Product pages cache their reviews under this tag
  updateTag("reviews");
  refresh();
  return { ok: true, message };
}

const LABEL = { PENDING: "অপেক্ষমাণ", APPROVED: "অনুমোদিত", HIDDEN: "লুকানো" } as const;

/** Approve (show on the product page) or hide a review. */
export async function setReviewStatus(reviewId: unknown, status: unknown): Promise<ActionResult> {
  const admin = await requirePermission("reviews");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const rid = id.safeParse(reviewId);
  const st = z.enum(ReviewStatus).safeParse(status);
  if (!rid.success || !st.success) return { ok: false, message: "ভুল তথ্য" };
  const r = await prisma.productReview.update({ where: { id: rid.data }, data: { status: st.data }, select: { customer: { select: { name: true } }, product: { select: { name: true } } } }).catch(() => null);
  if (!r) return { ok: false, message: "রিভিউ পাওয়া যায়নি" };
  await logActivity(admin, { action: "review.status", section: "reviews", summary: `${r.customer.name}-এর রিভিউ (${r.product.name.split("|")[0].trim()}) ${LABEL[st.data]} করেছেন` });
  return done(`রিভিউ ${LABEL[st.data]}`);
}

const replySchema = z.object({ id, reply: z.string().transform(cleanText).pipe(z.string().max(600, "উত্তর ৬০০ অক্ষরের মধ্যে লিখুন")) });

/** The shop's public answer under a review (empty = remove). */
export async function replyReview(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("reviews");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = replySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const r = await prisma.productReview.update({ where: { id: parsed.data.id }, data: { reply: parsed.data.reply || null }, select: { customer: { select: { name: true } } } }).catch(() => null);
  if (!r) return { ok: false, message: "রিভিউ পাওয়া যায়নি" };
  await logActivity(admin, { action: "review.reply", section: "reviews", summary: `${r.customer.name}-এর রিভিউতে উত্তর ${parsed.data.reply ? "দিয়েছেন" : "মুছেছেন"}` });
  return done(parsed.data.reply ? "উত্তর সেভ হয়েছে" : "উত্তর মুছে দেওয়া হয়েছে");
}

export async function deleteReview(reviewId: unknown): Promise<ActionResult> {
  const admin = await requirePermission("reviews", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const rid = id.safeParse(reviewId);
  if (!rid.success) return { ok: false, message: "ভুল তথ্য" };
  const r = await prisma.productReview.delete({ where: { id: rid.data }, select: { customer: { select: { name: true } } } }).catch(() => null);
  if (!r) return { ok: false, message: "রিভিউ পাওয়া যায়নি" };
  await logActivity(admin, { action: "review.delete", section: "reviews", summary: `${r.customer.name}-এর রিভিউ ডিলিট করেছেন` });
  return done("রিভিউ ডিলিট হয়েছে");
}
