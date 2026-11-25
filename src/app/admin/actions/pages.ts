"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { POLICY_PAGES, isPolicySlug } from "@/config/default-pages";
import { DEFAULT_GALLERY } from "@/config/home-gallery";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import type { ActionResult } from "./orders";

const slugSchema = z.string().refine(isPolicySlug, "পেজ পাওয়া যায়নি");

const pageSchema = z.object({
  slug: slugSchema,
  title: z.string().trim().min(2, "শিরোনাম লিখুন").max(120, "শিরোনাম ১২০ অক্ষরের মধ্যে"),
  content: z.string().trim().min(20, "পেজের লেখা দিন").max(30000, "লেখা অনেক বড় (৩০,০০০ অক্ষরের মধ্যে)"),
  enabled: z.boolean(),
});

const labelOf = (slug: string) => POLICY_PAGES.find((p) => p.slug === slug)?.label ?? slug;

function done(message: string): ActionResult {
  updateTag(TAGS.pages);
  refresh();
  return { ok: true, message };
}

/** Saves a policy page's title, text and on/off switch. */
export async function savePolicyPage(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("pages");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = pageSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { slug, ...data } = parsed.data;
  await prisma.page.upsert({ where: { slug }, update: data, create: { slug, ...data } });
  await logActivity(admin, { action: "pages.save", section: "pages", summary: `${labelOf(slug)} পেজ এডিট করেছেন`, entityId: slug });
  return done("পেজ সেভ হয়েছে");
}

/** Shows or hides a policy page on the website (keeps its text). */
export async function setPolicyPageEnabled(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("pages");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = z.object({ slug: slugSchema, enabled: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { slug, enabled } = parsed.data;
  const d = POLICY_PAGES.find((p) => p.slug === slug)!;
  await prisma.page.upsert({ where: { slug }, update: { enabled }, create: { slug, title: d.title, content: d.content, enabled } });
  await logActivity(admin, {
    action: "pages.toggle",
    section: "pages",
    summary: `${d.label} পেজ ${enabled ? "চালু" : "বন্ধ"} করেছেন`,
    entityId: slug,
  });
  return done(enabled ? "পেজ ওয়েবসাইটে চালু হয়েছে" : "পেজ ওয়েবসাইট থেকে লুকানো হয়েছে");
}

/** Throws away the admin's text and goes back to the built-in default. */
export async function resetPolicyPage(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("pages");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = slugSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  await prisma.page.deleteMany({ where: { slug: parsed.data } });
  await logActivity(admin, { action: "pages.reset", section: "pages", summary: `${labelOf(parsed.data)} পেজ আগের লেখায় ফিরিয়েছেন`, entityId: parsed.data });
  return done("আগের (default) লেখায় ফিরে গেছে");
}

const gallerySchema = z
  .array(
    z.object({
      slot: z.number().int().min(0).max(DEFAULT_GALLERY.length - 1),
      // Only images uploaded through the admin, or the built-in ones
      image: z.string().regex(/^\/(uploads\/gallery|images)\/[\w.-]+\.webp$/, "ছবি আবার আপলোড করুন"),
      title: z.string().trim().min(2, "প্রতিটি ছবির শিরোনাম দিন").max(60, "শিরোনাম ৬০ অক্ষরের মধ্যে"),
      text: z.string().trim().max(120, "লাইন ১২০ অক্ষরের মধ্যে"),
    }),
  )
  .length(DEFAULT_GALLERY.length);

/** Saves the home page photo grid. */
export async function saveHomeGallery(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("pages");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = gallerySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  await prisma.siteSetting.upsert({
    where: { id: 1 },
    update: { homeGallery: parsed.data },
    create: { id: 1, homeGallery: parsed.data },
  });
  await logActivity(admin, { action: "pages.gallery", section: "pages", summary: "হোমপেজের ছবি পরিবর্তন করেছেন" });
  return done("হোমপেজের ছবি সেভ হয়েছে");
}
