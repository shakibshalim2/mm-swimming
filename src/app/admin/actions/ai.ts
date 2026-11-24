"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { AI_MODELS, getAiConfig, getAiStatus } from "@/lib/ai/config";
import { AiError, testDeepseek } from "@/lib/ai/deepseek";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { decryptSecret, encryptSecret } from "@/lib/secrets";
import type { ActionResult } from "./orders";

const schema = z.object({
  // DeepSeek keys look like "sk-" followed by letters/numbers. Empty = keep the saved key.
  apiKey: z
    .string()
    .trim()
    .max(200, "Key অনেক বড়")
    .refine((v) => v === "" || /^sk-[A-Za-z0-9_\-]{16,190}$/.test(v), "Key সঠিক নয় (sk- দিয়ে শুরু হয়, স্পেস ছাড়া কপি-পেস্ট করুন)"),
  model: z.enum(AI_MODELS.map((m) => m.id) as [string, ...string[]], { message: "Model বেছে নিন" }),
  enabled: z.boolean(),
});

async function save(data: { deepseekApiKeyEnc?: string | null; aiModel?: string; aiEnabled?: boolean }) {
  await prisma.siteSetting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  updateTag(TAGS.settings); // show/hide the chat bubble on the shop
  refresh();
}

/** Saves the DeepSeek key, model and on/off switch. */
export async function saveAiSettings(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("integrations");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { apiKey, model, enabled } = parsed.data;

  const current = await prisma.siteSetting.findUnique({ where: { id: 1 }, select: { deepseekApiKeyEnc: true } });
  if (!apiKey && !decryptSecret(current?.deepseekApiKeyEnc)) return { ok: false, message: "DeepSeek API key দিন" };

  await save({ ...(apiKey ? { deepseekApiKeyEnc: encryptSecret(apiKey) } : {}), aiModel: model, aiEnabled: enabled });
  await logActivity(admin, {
    action: "integrations.ai_settings",
    section: "integrations",
    summary: `AI chat ${enabled ? "চালু" : "বন্ধ"} (${model})${apiKey ? ", নতুন API key" : ""}`,
    details: { model, enabled, apiKey: apiKey ? `••••${apiKey.slice(-4)}` : "unchanged" },
  });
  return { ok: true, message: enabled ? "সেভ হয়েছে। AI chat ওয়েবসাইটে চালু।" : "সেভ হয়েছে। AI chat বন্ধ।" };
}

export async function removeAiKey(): Promise<ActionResult> {
  const admin = await requirePermission("integrations", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  await save({ deepseekApiKeyEnc: null });
  await logActivity(admin, { action: "integrations.ai_remove", section: "integrations", summary: "DeepSeek API key মুছে দিয়েছেন" });
  return { ok: true, message: "DeepSeek key মুছে ফেলা হয়েছে, AI chat বন্ধ।" };
}

/** Sends a tiny request to DeepSeek with the saved key and model. */
export async function testAi(): Promise<ActionResult> {
  const admin = await requirePermission("integrations");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const status = await getAiStatus();
  if (!status.ready) return { ok: false, message: "আগে API key সেভ করুন" };
  const config = await getAiConfig();
  if (!config) return { ok: false, message: "AI chat বন্ধ আছে। চালু করে সেভ করুন, তারপর test করুন।" };
  try {
    const model = await testDeepseek(config.apiKey, config.model);
    return { ok: true, message: `সংযোগ ঠিক আছে (${model})। ওয়েবসাইটে AI chat কাজ করছে।` };
  } catch (err) {
    return { ok: false, message: err instanceof AiError ? err.message : "DeepSeek-এ সংযোগ করা যায়নি" };
  }
}
