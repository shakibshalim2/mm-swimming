"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import type { ActionResult } from "./orders";

const schema = z.object({
  productId: z.number().int().positive(),
  variantId: z.number().int().positive().nullable(),
  stock: z.number().int().min(0, "স্টক ০ বা বেশি").max(1_000_000),
  inStock: z.boolean(),
});

/** Quick stock change from Admin → Inventory. */
export async function updateStock(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("products");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { productId, variantId, stock, inStock } = parsed.data;
  const product = await prisma.product.findUnique({ where: { id: productId }, select: { name: true } });
  if (!product) return { ok: false, message: "প্রোডাক্ট পাওয়া যায়নি" };
  if (variantId) {
    const { count } = await prisma.productVariant.updateMany({ where: { id: variantId, productId }, data: { stock, inStock } });
    if (!count) return { ok: false, message: "অপশন পাওয়া যায়নি" };
  } else {
    await prisma.product.update({ where: { id: productId }, data: { stock, inStock } });
  }
  await logActivity(admin, {
    action: "product.stock",
    section: "products",
    entityId: productId,
    summary: `স্টক আপডেট: ${product.name.split("|")[0].trim()} → ${stock}${inStock ? "" : " (Out of stock)"}`,
  });
  updateTag(TAGS.products);
  refresh();
  return { ok: true, message: "স্টক আপডেট হয়েছে" };
}
