import "server-only";
import { prisma } from "@/lib/db";
import { decryptSecret, maskSecret } from "@/lib/secrets";

/** Models offered in Admin → Integrations (DeepSeek API, Nov 2026). */
export const AI_MODELS = [
  { id: "deepseek-flash", label: "DeepSeek Flash (দ্রুত, কম খরচ — recommended)" },
  { id: "deepseek-v4-pro", label: "DeepSeek V4 Pro (বেশি স্মার্ট, খরচ বেশি)" },
] as const;
export const DEFAULT_AI_MODEL = AI_MODELS[0].id;

export type AiConfig = { apiKey: string; model: string };

async function row() {
  return prisma.siteSetting.findUnique({
    where: { id: 1 },
    select: { deepseekApiKeyEnc: true, aiModel: true, aiEnabled: true },
  });
}

/** Key + model for the chat route, or null when the assistant is off or not set up. */
export async function getAiConfig(): Promise<AiConfig | null> {
  const r = await row();
  const apiKey = decryptSecret(r?.deepseekApiKeyEnc);
  if (!r?.aiEnabled || !apiKey) return null;
  return { apiKey, model: r.aiModel || DEFAULT_AI_MODEL };
}

/** What the admin page may show. */
export async function getAiStatus() {
  const r = await row();
  const apiKey = decryptSecret(r?.deepseekApiKeyEnc);
  return {
    apiKey: maskSecret(apiKey),
    model: r?.aiModel || DEFAULT_AI_MODEL,
    enabled: r?.aiEnabled ?? true,
    ready: !!apiKey,
    unreadable: !!r?.deepseekApiKeyEnc && !apiKey,
  };
}
export type AiStatus = Awaited<ReturnType<typeof getAiStatus>>;
