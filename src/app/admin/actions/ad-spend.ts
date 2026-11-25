"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { syncAdSpendFromMeta } from "@/lib/ad-spend";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { ActionResult } from "./orders";

const entry = z.object({
  id: z.number().int().positive().optional(),
  day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "তারিখ দিন"),
  amount: z.number().min(0, "খরচ ০ বা বেশি").max(100_000_000, "খরচ অনেক বড়"),
  note: z.string().trim().max(200, "নোট ২০০ অক্ষরের মধ্যে"),
});

/** Adds or edits one ad spend entry (taka). */
export async function saveAdSpend(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("ads");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = entry.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, day, amount, note } = parsed.data;
  const data = { day, amount, note: note || null };
  if (id) await prisma.adSpend.update({ where: { id }, data });
  else await prisma.adSpend.create({ data });
  await logActivity(admin, { action: id ? "ads.spend_edit" : "ads.spend_add", section: "ads", summary: `Ad খরচ ${id ? "এডিট" : "যোগ"} করেছেন: ${day}, ৳${amount}` });
  refresh();
  return { ok: true, message: id ? "খরচ আপডেট হয়েছে" : "খরচ যোগ হয়েছে" };
}

export async function deleteAdSpends(ids: unknown): Promise<ActionResult> {
  const admin = await requirePermission("ads", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = z.array(z.number().int().positive()).min(1).max(500).safeParse(ids);
  if (!parsed.success) return { ok: false, message: "কিছু বাছাই করা হয়নি" };
  const { count } = await prisma.adSpend.deleteMany({ where: { id: { in: parsed.data } } });
  await logActivity(admin, { action: "ads.spend_delete", section: "ads", summary: `${count} টি Ad খরচের এন্ট্রি ডিলিট করেছেন` });
  refresh();
  return { ok: true, message: `${count} টি এন্ট্রি ডিলিট হয়েছে` };
}

/** Pulls the last 90 days of spend from Meta now. */
export async function syncAdSpend(): Promise<ActionResult> {
  const admin = await requirePermission("ads");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const r = await syncAdSpendFromMeta(90);
  if (r.ok) {
    await logActivity(admin, { action: "ads.spend_sync", section: "ads", summary: r.message });
    refresh();
  }
  return { ok: r.ok, message: r.message };
}
