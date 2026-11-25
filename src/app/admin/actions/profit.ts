"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { ActionResult } from "./orders";

const schema = z.object({
  codFeePercent: z.number().min(0, "০ বা বেশি").max(20, "২০% এর বেশি নয়"),
  gatewayFeePercent: z.number().min(0, "০ বা বেশি").max(20, "২০% এর বেশি নয়"),
});

/** Courier COD fee % and payment gateway fee % used by Profit & Loss. */
export async function saveProfitSettings(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("profit");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  await prisma.siteSetting.upsert({ where: { id: 1 }, update: parsed.data, create: { id: 1, ...parsed.data } });
  await logActivity(admin, {
    action: "settings.profit",
    section: "settings",
    summary: `লাভ-ক্ষতির হিসাব: COD ফি ${parsed.data.codFeePercent}%, Gateway ফি ${parsed.data.gatewayFeePercent}%`,
  });
  refresh();
  return { ok: true, message: "হিসাবের সেটিংস সেভ হয়েছে" };
}
