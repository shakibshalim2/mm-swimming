"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getT } from "@/lib/admin-lang";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { normalizeBdPhone } from "@/lib/format";
import type { ActionResult } from "./orders";

const schema = z.object({
  chatEnabled: z.boolean(),
  chatGreeting: z.string().trim().max(200, "স্বাগত লেখা ২০০ অক্ষরের মধ্যে লিখুন"),
  chatWhatsapp: z.union([z.literal(""), z.string().trim().refine((v) => normalizeBdPhone(v) !== null, "সঠিক WhatsApp নম্বর দিন (01XXXXXXXXX)")]),
  chatExtraInfo: z.string().trim().max(3000, "তথ্য ৩০০০ অক্ষরের মধ্যে লিখুন"),
});

/** Chat bubble text, its WhatsApp number and extra facts for the AI assistant. */
export async function saveChatSettings(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("settings");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const t = await getT();
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;
  const wa = d.chatWhatsapp ? `88${normalizeBdPhone(d.chatWhatsapp)}` : null;
  const data = { chatEnabled: d.chatEnabled, chatGreeting: d.chatGreeting || null, chatWhatsapp: wa, chatExtraInfo: d.chatExtraInfo || null };
  await prisma.siteSetting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  updateTag(TAGS.settings);
  await logActivity(admin, { action: "settings.chat", section: "settings", summary: `ওয়েবসাইট চ্যাটের সেটিংস বদলেছেন (${d.chatEnabled ? "চালু" : "বন্ধ"})` });
  refresh();
  return { ok: true, message: t("Chat settings saved", "চ্যাটের সেটিংস সেভ হয়েছে") };
}
