"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getAdsConfig, META_TAG, MetaError, testAdsAccount } from "@/lib/meta-ads";
import { decryptSecret, encryptSecret } from "@/lib/secrets";
import type { ActionResult } from "./orders";

const schema = z.object({
  // Empty = keep the saved token
  token: z
    .string()
    .trim()
    .max(1000, "Token অনেক বড়")
    .refine((v) => v === "" || /^EA[A-Za-z0-9]{20,990}$/.test(v), "Token সঠিক নয় (EAA… দিয়ে শুরু হয়, স্পেস ছাড়া কপি করুন)"),
  accountId: z
    .string()
    .trim()
    .transform((v) => v.replace(/^act_/i, ""))
    .refine((v) => /^\d{5,25}$/.test(v), "Ad Account ID শুধু সংখ্যা (act_ ছাড়া বা সহ)"),
  usdToBdt: z.number().min(0).max(1000).nullable(),
});

function done(message: string): ActionResult {
  updateTag(META_TAG);
  refresh();
  return { ok: true, message };
}

/** Saves the Meta access token (encrypted), ad account and dollar rate, after checking them with Meta. */
export async function saveMetaAds(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("ads");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { token, accountId, usdToBdt } = parsed.data;

  const saved = await prisma.siteSetting.findUnique({ where: { id: 1 }, select: { metaAdsTokenEnc: true } });
  const useToken = token || decryptSecret(saved?.metaAdsTokenEnc);
  if (!useToken) return { ok: false, message: "Access token দিন" };

  let account: string;
  try {
    account = await testAdsAccount(useToken, accountId);
  } catch (e) {
    return { ok: false, message: e instanceof MetaError ? e.message : "Meta-এ সংযোগ করা যায়নি" };
  }

  const data = { ...(token ? { metaAdsTokenEnc: encryptSecret(token) } : {}), metaAdAccountId: accountId, usdToBdt };
  await prisma.siteSetting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  await logActivity(admin, {
    action: "ads.connect",
    section: "ads",
    summary: `Meta Ads সংযোগ সেভ করেছেন: ${account}${token ? ", নতুন token" : ""}`,
    details: { accountId, usdToBdt, token: token ? `••••${token.slice(-4)}` : "unchanged" },
  });
  return done(`সংযোগ হয়েছে: ${account}`);
}

export async function testMetaAds(): Promise<ActionResult> {
  const admin = await requirePermission("ads");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const cfg = await getAdsConfig();
  if (!cfg) return { ok: false, message: "আগে token ও Ad Account ID সেভ করুন" };
  try {
    return done(`সংযোগ ঠিক আছে: ${await testAdsAccount(cfg.token, cfg.accountId)}`);
  } catch (e) {
    return { ok: false, message: e instanceof MetaError ? e.message : "Meta-এ সংযোগ করা যায়নি" };
  }
}

export async function removeMetaAds(): Promise<ActionResult> {
  const admin = await requirePermission("ads", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  await prisma.siteSetting.updateMany({ where: { id: 1 }, data: { metaAdsTokenEnc: null, metaAdAccountId: null } });
  await logActivity(admin, { action: "ads.remove", section: "ads", summary: "Meta Ads সংযোগ মুছে দিয়েছেন" });
  return done("Meta Ads সংযোগ মুছে ফেলা হয়েছে");
}
