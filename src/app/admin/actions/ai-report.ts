"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { AiError } from "@/lib/ai/deepseek";
import { generateBrain, generateDailyReport } from "@/lib/ai-report";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import type { ActionResult } from "./orders";

const fail = (e: unknown): ActionResult => ({ ok: false, message: e instanceof AiError || e instanceof Error ? e.message : "AI রিপোর্ট বানানো যায়নি" });

/** Writes the day's AI report again with fresh numbers. */
export async function regenerateReport(day: unknown): Promise<ActionResult> {
  const admin = await requirePermission("profit");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const d = z.string().regex(/^\d{4}-\d{2}-\d{2}$/).safeParse(day);
  if (!d.success) return { ok: false, message: "তারিখ সঠিক নয়" };
  try {
    await generateDailyReport(d.data);
  } catch (e) {
    return fail(e);
  }
  refresh();
  return { ok: true, message: "নতুন AI রিপোর্ট তৈরি হয়েছে" };
}

/** 14-day analysis. */
export async function runBusinessBrain(): Promise<ActionResult> {
  const admin = await requirePermission("profit");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  try {
    await generateBrain();
  } catch (e) {
    return fail(e);
  }
  refresh();
  return { ok: true, message: "বিশ্লেষণ তৈরি হয়েছে" };
}
