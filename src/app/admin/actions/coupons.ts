"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import type { ActionResult } from "./orders";

const DHAKA = 6 * 60 * 60 * 1000;
/** yyyy-mm-dd (Bangladesh day) → start or end of that day as an instant. */
const dayEdge = (v: string, end: boolean) => new Date(Date.parse(`${v}T00:00:00Z`) - DHAKA + (end ? 86_400_000 - 1 : 0));
const optDay = z.union([z.literal(""), z.string().regex(/^\d{4}-\d{2}-\d{2}$/, "তারিখ সঠিক নয়")]);
const optInt = z.number().int().min(1).max(10_000_000).nullable();

const schema = z
  .object({
    id: z.number().int().positive().nullable(),
    code: z
      .string()
      .trim()
      .transform((v) => v.toUpperCase())
      .refine((v) => /^[A-Z0-9-]{3,30}$/.test(v), "কোড ৩–৩০ অক্ষর, শুধু ইংরেজি অক্ষর, সংখ্যা ও -"),
    type: z.enum(["PERCENT", "FIXED"]),
    value: z.number().int().min(1, "ছাড়ের পরিমাণ দিন").max(10_000_000),
    minOrder: z.number().int().min(0).max(10_000_000),
    maxDiscount: optInt,
    usageLimit: optInt,
    startsAt: optDay,
    endsAt: optDay,
    isActive: z.boolean(),
    note: z.string().trim().max(200, "নোট ২০০ অক্ষরের মধ্যে"),
  })
  .refine((c) => c.type !== "PERCENT" || c.value <= 90, { message: "শতকরা ছাড় ৯০% এর বেশি হতে পারে না", path: ["value"] })
  .refine((c) => !c.startsAt || !c.endsAt || c.startsAt <= c.endsAt, { message: "শেষ তারিখ শুরুর তারিখের পরে হতে হবে", path: ["endsAt"] });

export async function saveCoupon(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("products");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { id, startsAt, endsAt, note, ...d } = parsed.data;
  const data = {
    ...d,
    maxDiscount: d.type === "PERCENT" ? d.maxDiscount : null,
    startsAt: startsAt ? dayEdge(startsAt, false) : null,
    endsAt: endsAt ? dayEdge(endsAt, true) : null,
    note: note || null,
  };
  try {
    if (id) await prisma.coupon.update({ where: { id }, data });
    else await prisma.coupon.create({ data });
  } catch (e) {
    if (e instanceof Prisma.PrismaClientKnownRequestError && e.code === "P2002") return { ok: false, message: "এই কোডের কুপন আগেই আছে" };
    throw e;
  }
  const what = d.type === "PERCENT" ? `${d.value}%` : `৳${d.value}`;
  await logActivity(admin, { action: id ? "coupon.update" : "coupon.create", section: "products", summary: `কুপন ${d.code} ${id ? "এডিট" : "তৈরি"} করেছেন (${what})` });
  refresh();
  return { ok: true, message: id ? "কুপন আপডেট হয়েছে" : "কুপন তৈরি হয়েছে" };
}

export async function setCouponActive(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("products");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = z.object({ id: z.number().int().positive(), isActive: z.boolean() }).safeParse(input);
  if (!parsed.success) return { ok: false, message: "কুপন পাওয়া যায়নি" };
  const c = await prisma.coupon.update({ where: { id: parsed.data.id }, data: { isActive: parsed.data.isActive } }).catch(() => null);
  if (!c) return { ok: false, message: "কুপন পাওয়া যায়নি" };
  await logActivity(admin, { action: "coupon.toggle", section: "products", summary: `কুপন ${c.code} ${c.isActive ? "চালু" : "বন্ধ"} করেছেন` });
  refresh();
  return { ok: true, message: c.isActive ? "কুপন চালু হয়েছে" : "কুপন বন্ধ হয়েছে" };
}

export async function deleteCoupon(id: unknown): Promise<ActionResult> {
  const admin = await requirePermission("products", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = z.number().int().positive().safeParse(id);
  if (!parsed.success) return { ok: false, message: "কুপন পাওয়া যায়নি" };
  const c = await prisma.coupon.delete({ where: { id: parsed.data } }).catch(() => null);
  if (!c) return { ok: false, message: "কুপন পাওয়া যায়নি" };
  await logActivity(admin, { action: "coupon.delete", section: "products", summary: `কুপন ${c.code} ডিলিট করেছেন` });
  refresh();
  return { ok: true, message: "কুপন ডিলিট হয়েছে" };
}
