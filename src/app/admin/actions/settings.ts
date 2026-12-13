"use server";

import bcrypt from "bcryptjs";
import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { changes, fieldList, logActivity } from "@/lib/activity";
import { createSession, NO_ACCESS_MESSAGE, requireAdmin, requirePermission } from "@/lib/auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { SOCIAL_PLATFORMS, isPlatformUrl, type SocialPlatform } from "@/config/social";
import { normalizeBdPhone } from "@/lib/format";
import type { ActionResult } from "./orders";

const settingsSchema = z.object({
  deliveryFeeInsideDhaka: z.number().int().min(0).max(100000),
  deliveryFeeOutsideDhaka: z.number().int().min(0).max(100000),
  deliveryTimeInside: z.string().trim().max(40, "ডেলিভারি সময় ৪০ অক্ষরের মধ্যে লিখুন"),
  deliveryTimeOutside: z.string().trim().max(40, "ডেলিভারি সময় ৪০ অক্ষরের মধ্যে লিখুন"),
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
  legalName: z.string().trim().max(150, "নাম অনেক বড়"),
  tradeLicense: z.string().trim().max(60, "Trade License নম্বর অনেক বড়"),
  tinNumber: z.string().trim().max(40, "TIN অনেক বড়"),
  binNumber: z.string().trim().max(40, "BIN অনেক বড়"),
  hotline: z.union([z.literal(""), z.string().trim().max(30).refine((v) => normalizeBdPhone(v) !== null || /^\+?[\d\s-]{6,20}$/.test(v), "সঠিক হটলাইন নম্বর দিন")]),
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
    deliveryTimeInside: p.deliveryTimeInside || null,
    deliveryTimeOutside: p.deliveryTimeOutside || null,
    legalName: p.legalName || null,
    tradeLicense: p.tradeLicense || null,
    tinNumber: p.tinNumber || null,
    binNumber: p.binNumber || null,
    hotline: p.hotline || null,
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

const socialSchema = z
  .array(
    z.object({
      platform: z.enum(SOCIAL_PLATFORMS.map((p) => p.id) as [SocialPlatform, ...SocialPlatform[]]),
      url: z.string().trim().max(300, "লিংক অনেক বড়"),
      enabled: z.boolean(),
    }),
  )
  .max(SOCIAL_PLATFORMS.length)
  .superRefine((list, ctx) => {
    for (const l of list) {
      const label = SOCIAL_PLATFORMS.find((p) => p.id === l.platform)?.label;
      if (l.enabled && !l.url) ctx.addIssue({ code: "custom", message: `${label}: লিংক দিন, নয়তো বন্ধ রাখুন` });
      else if (l.url && !isPlatformUrl(l.platform, l.url)) ctx.addIssue({ code: "custom", message: `${label}: সঠিক লিংক দিন (https://... দিয়ে)` });
    }
  });

/** Social media icons: link + on/off for each network. */
export async function saveSocialLinks(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("settings");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = socialSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const list = parsed.data.filter((l) => l.url);
  // The Facebook link also feeds the old field, which older parts of the site still read
  const facebookUrl = list.find((l) => l.platform === "facebook" && l.enabled)?.url ?? null;
  await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: { socialLinks: list, facebookUrl },
    create: { id: 1, socialLinks: list, facebookUrl },
  });
  const on = list.filter((l) => l.enabled).map((l) => SOCIAL_PLATFORMS.find((p) => p.id === l.platform)?.label);
  await logActivity(admin, { action: "settings.social", section: "settings", summary: `Social media লিংক আপডেট করেছেন (চালু: ${on.join(", ") || "কোনোটি না"})` });
  updateTag(TAGS.settings);
  refresh();
  return { ok: true, message: "Social media সেভ হয়েছে" };
}

const checkoutPaymentSchema = z
  .object({
    bkashEnabled: z.boolean(),
    bkashNumber: z.string().trim().max(20),
  })
  .transform((d) => ({ ...d, bkashNumber: normalizeBdPhone(d.bkashNumber) ?? d.bkashNumber }))
  .refine((d) => !d.bkashNumber || /^01[3-9]\d{8}$/.test(d.bkashNumber), { message: "সঠিক bKash নম্বর দিন (01XXXXXXXXX)" })
  .refine((d) => !d.bkashEnabled || !!d.bkashNumber, { message: "bKash চালু করতে নম্বর দিন" });

/** Checkout payment options: cash on delivery always; personal bKash Send Money when switched on. */
export async function saveCheckoutPayment(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("settings");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = checkoutPaymentSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const data = { bkashEnabled: parsed.data.bkashEnabled, bkashNumber: parsed.data.bkashNumber || null };
  await prisma.siteSetting.upsert({ where: { id: 1 }, update: data, create: { id: 1, ...data } });
  await logActivity(admin, {
    action: "settings.checkout_payment",
    section: "settings",
    summary: `Checkout bKash ${data.bkashEnabled ? `চালু (${data.bkashNumber})` : "বন্ধ"} করেছেন`,
  });
  updateTag(TAGS.settings);
  refresh();
  return { ok: true, message: data.bkashEnabled ? "bKash পেমেন্ট চালু হয়েছে" : "সেভ হয়েছে। bKash পেমেন্ট বন্ধ।" };
}
