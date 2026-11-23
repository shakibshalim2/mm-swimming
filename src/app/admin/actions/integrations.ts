"use server";

import { randomBytes } from "node:crypto";
import { refresh } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getSteadfastWebhookToken } from "@/lib/integrations";
import { encryptSecret } from "@/lib/secrets";
import { getSteadfastBalance } from "@/lib/steadfast";
import type { ActionResult } from "./orders";

// Steadfast keys are long random strings without spaces
const keyField = z
  .string()
  .trim()
  .max(200, "Key অনেক বড়")
  .refine((v) => v === "" || /^[A-Za-z0-9._\-]{8,200}$/.test(v), "Key সঠিক নয় (স্পেস ছাড়া কপি-পেস্ট করুন)");

const steadfastSchema = z.object({ apiKey: keyField, secretKey: keyField });

async function ensureRow() {
  await prisma.siteSetting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });
}

/** Saves the Steadfast API keys. An empty field keeps the key that is already saved. */
export async function saveSteadfastKeys(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("integrations");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = steadfastSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { apiKey, secretKey } = parsed.data;
  if (!apiKey && !secretKey) return { ok: false, message: "API key বা Secret key দিন" };

  await ensureRow();
  await prisma.siteSetting.update({
    where: { id: 1 },
    data: {
      ...(apiKey ? { steadfastApiKeyEnc: encryptSecret(apiKey) } : {}),
      ...(secretKey ? { steadfastSecretKeyEnc: encryptSecret(secretKey) } : {}),
    },
  });
  const changed = [apiKey && "API key", secretKey && "Secret key"].filter(Boolean).join(" ও ");
  await logActivity(admin, {
    action: "integrations.steadfast_keys",
    section: "integrations",
    // Never store the keys themselves in the history, only which one changed
    summary: "Steadfast " + changed + " পরিবর্তন করেছেন",
    details: { apiKey: apiKey ? `••••${apiKey.slice(-4)}` : "unchanged", secretKey: secretKey ? `••••${secretKey.slice(-4)}` : "unchanged" },
  });
  refresh();
  return { ok: true, message: `Steadfast ${changed} সেভ হয়েছে` };
}

export async function removeSteadfastKeys(): Promise<ActionResult> {
  const admin = await requirePermission("integrations", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  await ensureRow();
  await prisma.siteSetting.update({ where: { id: 1 }, data: { steadfastApiKeyEnc: null, steadfastSecretKeyEnc: null } });
  await logActivity(admin, { action: "integrations.steadfast_remove", section: "integrations", summary: "Steadfast API key মুছে দিয়েছেন" });
  refresh();
  return { ok: true, message: "Steadfast key মুছে ফেলা হয়েছে" };
}

/** Checks the saved keys by asking Steadfast for the account balance. */
export async function testSteadfast(): Promise<ActionResult> {
  const admin = await requirePermission("integrations");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  try {
    const balance = await getSteadfastBalance();
    return { ok: true, message: `সংযোগ ঠিক আছে। Steadfast balance: ৳${balance.toLocaleString("en-IN")}` };
  } catch (err) {
    return { ok: false, message: err instanceof Error ? err.message : "Connection failed" };
  }
}

/** New random webhook token. The old one stops working immediately. */
export async function generateWebhookToken(): Promise<ActionResult & { token?: string }> {
  const admin = await requirePermission("integrations");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const token = randomBytes(24).toString("hex");
  await ensureRow();
  await prisma.siteSetting.update({ where: { id: 1 }, data: { steadfastWebhookTokenEnc: encryptSecret(token) } });
  await logActivity(admin, {
    action: "integrations.webhook_token",
    section: "integrations",
    summary: "নতুন Steadfast webhook token তৈরি করেছেন",
  });
  refresh();
  return { ok: true, message: "নতুন token তৈরি হয়েছে। এটি Steadfast panel-এ বসান।", token };
}

/** Shows the saved token so it can be copied into the Steadfast panel (recorded in the history). */
export async function revealWebhookToken(): Promise<ActionResult & { token?: string }> {
  const admin = await requirePermission("integrations");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const token = await getSteadfastWebhookToken();
  if (!token) return { ok: false, message: "কোনো token সেভ করা নেই" };
  await logActivity(admin, { action: "integrations.webhook_token_view", section: "integrations", summary: "Steadfast webhook token দেখেছেন" });
  return { ok: true, message: "Token দেখানো হচ্ছে", token };
}
