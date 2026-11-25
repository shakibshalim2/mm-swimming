"use server";

import { refresh, updateTag } from "next/cache";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { PAYMENTS_TAG } from "@/lib/steadfast-payments";
import type { ActionResult } from "./orders";

/** Forgets the cached payout list so the page fetches it from Steadfast again. */
export async function refreshSteadfastPayments(): Promise<ActionResult> {
  const admin = await requirePermission("profit");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  updateTag(PAYMENTS_TAG);
  refresh();
  return { ok: true, message: "Steadfast থেকে নতুন করে আনা হচ্ছে" };
}
