"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getT } from "@/lib/admin-lang";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { ActionResult } from "./orders";

const schema = z.object({
  id: z.number().int().positive(),
  status: z.enum(["OPEN", "CONTACTED", "DISMISSED"]),
  note: z.string().trim().max(300, "নোট ৩০০ অক্ষরের মধ্যে লিখুন"),
});

/** Marks an unfinished checkout as contacted or not needed, with a short note. */
export async function updateCheckoutDraft(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const t = await getT();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;
  const row = await prisma.checkoutDraft.findUnique({ where: { id: d.id }, select: { phone: true, status: true } });
  if (!row) return { ok: false, message: t("Not found", "পাওয়া যায়নি") };
  if (row.status === "ORDERED") return { ok: false, message: t("This one already became an order", "এটি ইতিমধ্যে অর্ডার হয়ে গেছে") };
  await prisma.checkoutDraft.update({ where: { id: d.id }, data: { status: d.status, note: d.note || null } });
  await logActivity(admin, { action: "checkout.followup", section: "orders", entityId: row.phone, summary: `অসম্পূর্ণ চেকআউট ${row.phone}: ${d.status}` });
  refresh();
  return { ok: true, message: t("Saved", "সেভ হয়েছে") };
}
