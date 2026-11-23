import "server-only";
import { prisma } from "@/lib/db";
import { decryptSecret, maskSecret } from "@/lib/secrets";

/** Integration keys entered in Admin → Integrations (decrypted, server-side only). */
export type SteadfastConfig = { apiKey: string; secretKey: string } | null;

async function row() {
  return prisma.siteSetting.findUnique({
    where: { id: 1 },
    select: { steadfastApiKeyEnc: true, steadfastSecretKeyEnc: true, steadfastWebhookTokenEnc: true },
  });
}

export async function getSteadfastConfig(): Promise<SteadfastConfig> {
  const r = await row();
  const apiKey = decryptSecret(r?.steadfastApiKeyEnc);
  const secretKey = decryptSecret(r?.steadfastSecretKeyEnc);
  return apiKey && secretKey ? { apiKey, secretKey } : null;
}

export async function getSteadfastWebhookToken(): Promise<string | null> {
  return decryptSecret((await row())?.steadfastWebhookTokenEnc);
}

/** What the admin page may show: masked values and whether each one can be read. */
export async function getIntegrationStatus() {
  const r = await row();
  const apiKey = decryptSecret(r?.steadfastApiKeyEnc);
  const secretKey = decryptSecret(r?.steadfastSecretKeyEnc);
  const webhookToken = decryptSecret(r?.steadfastWebhookTokenEnc);
  return {
    steadfastApiKey: maskSecret(apiKey),
    steadfastSecretKey: maskSecret(secretKey),
    steadfastWebhookToken: maskSecret(webhookToken),
    steadfastReady: !!(apiKey && secretKey),
    webhookReady: !!webhookToken,
    // Stored but unreadable: AUTH_SECRET was changed, keys must be entered again
    unreadable:
      (!!r?.steadfastApiKeyEnc && !apiKey) ||
      (!!r?.steadfastSecretKeyEnc && !secretKey) ||
      (!!r?.steadfastWebhookTokenEnc && !webhookToken),
  };
}

export async function steadfastReady(): Promise<boolean> {
  return (await getSteadfastConfig()) !== null;
}
