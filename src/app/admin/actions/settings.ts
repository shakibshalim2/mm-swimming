"use server";

import bcrypt from "bcryptjs";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { changes, fieldList, logActivity } from "@/lib/activity";
import { createSession, NO_ACCESS_MESSAGE, requireAdmin, requirePermission } from "@/lib/auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import type { ActionResult } from "./orders";

const settingsSchema = z.object({
  deliveryFeeInsideDhaka: z.number().int().min(0).max(100000),
  deliveryFeeOutsideDhaka: z.number().int().min(0).max(100000),
  metaPixelId: z.union([z.literal(""), z.string().regex(/^\d{5,20}$/, "Pixel ID শুধু সংখ্যা")]),
  gtmId: z.union([z.literal(""), z.string().regex(/^GTM-[A-Z0-9]{4,12}$/, "GTM ID দেখতে GTM-XXXXXXX এর মতো")]),
  announcement: z.string().trim().max(200, "Notice ২০০ অক্ষরের মধ্যে লিখুন"),
  contactEmail: z.union([z.literal(""), z.email("সঠিক ইমেইল দিন").max(150)]),
  facebookUrl: z.union([
    z.literal(""),
    z
      .url("সঠিক লিংক দিন (https://...)")
      .max(300)
      .refine(
        (u) => /^https:\/\/([a-z0-9-]+\.)*(facebook\.com|fb\.com|fb\.me)(\/|$)/i.test(u),
        "Facebook-এর লিংক দিন (https://facebook.com/...)",
      ),
  ]),
  officeAddress: z.string().trim().max(300, "ঠিকানা অনেক বড়"),
});

export async function saveSettings(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("settings");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = settingsSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const p = parsed.data;
  const d = {
    ...p,
    metaPixelId: p.metaPixelId || null,
    gtmId: p.gtmId || null,
    announcement: p.announcement || null,
    contactEmail: p.contactEmail || null,
    facebookUrl: p.facebookUrl || null,
    officeAddress: p.officeAddress || null,
  };
  const before = (await prisma.siteSetting.findUnique({ where: { id: 1 } })) ?? {};
  await prisma.siteSetting.upsert({ where: { id: 1 }, update: d, create: { id: 1, ...d } });
  const changed = changes(before, d);
  if (changed) {
    await logActivity(admin, {
      action: "settings.update",
      section: "settings",
      summary: `Settings পরিবর্তন করেছেন (${fieldList(changed)})`,
      details: changed,
    });
  }
  updateTag(TAGS.settings);
  refresh();
  return { ok: true, message: "Settings সেভ হয়েছে" };
}

const passwordSchema = z
  .object({
    current: z.string().min(1, "বর্তমান password দিন").max(200),
    next: z.string().min(10, "নতুন password কমপক্ষে ১০ অক্ষর").max(200),
    confirm: z.string(),
  })
  .refine((d) => d.next === d.confirm, { message: "নতুন password মিলছে না", path: ["confirm"] });

export async function changePassword(input: unknown): Promise<ActionResult> {
  const admin = await requireAdmin();
  const parsed = passwordSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };

  const row = await prisma.adminUser.findUnique({ where: { id: admin.id } });
  if (!row || !(await bcrypt.compare(parsed.data.current, row.passwordHash))) {
    return { ok: false, message: "বর্তমান password ভুল" };
  }
  // New version signs out every other device; this browser gets a fresh session
  const updated = await prisma.adminUser.update({
    where: { id: admin.id },
    data: { passwordHash: await bcrypt.hash(parsed.data.next, 12), sessionVersion: { increment: 1 } },
  });
  await createSession(updated.id, updated.sessionVersion);
  await logActivity(admin, { action: "auth.password_change", section: "auth", summary: "নিজের password পরিবর্তন করেছেন" });
  return { ok: true, message: "Password পরিবর্তন হয়েছে। অন্য সব ডিভাইস থেকে logout করা হয়েছে।" };
}
