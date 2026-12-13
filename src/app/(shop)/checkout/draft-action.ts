"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { effectivePrice, normalizeBdPhone } from "@/lib/format";
import { clientIp, rateLimit } from "@/lib/rate-limit";

const draftSchema = z.object({
  phone: z.string().max(30),
  name: z.string().trim().max(100),
  location: z.string().trim().max(150),
  items: z
    .array(z.object({ productId: z.number().int().positive(), variantId: z.number().int().positive().nullable(), quantity: z.number().int().min(1).max(99) }))
    .min(1)
    .max(30),
});

/**
 * Remembers a checkout that has a phone number but no order yet, so the shop can call and help
 * (Admin → Incomplete checkouts). Prices come from the database. Quietly does nothing on bad input.
 */
export async function saveCheckoutDraft(input: unknown): Promise<void> {
  if (!rateLimit(`checkout-draft:${await clientIp()}`, 40, 10 * 60 * 1000)) return;
  const parsed = draftSchema.safeParse(input);
  if (!parsed.success) return;
  const phone = normalizeBdPhone(parsed.data.phone);
  if (!phone) return;

  const products = await prisma.product.findMany({
    where: { id: { in: parsed.data.items.map((i) => i.productId) }, isActive: true },
    select: { id: true, name: true, price: true, salePrice: true, variants: { select: { id: true, name: true, price: true, salePrice: true } } },
  });
  const items = parsed.data.items.flatMap((i) => {
    const p = products.find((x) => x.id === i.productId);
    if (!p) return [];
    const v = i.variantId ? p.variants.find((x) => x.id === i.variantId) : null;
    if (i.variantId && !v) return [];
    return [{ productId: p.id, variantId: v?.id ?? null, name: p.name.split("|")[0].trim() + (v ? ` (${v.name})` : ""), quantity: i.quantity, price: effectivePrice(v ?? p) }];
  });
  if (!items.length) return;
  const total = items.reduce((n, i) => n + i.price * i.quantity, 0);
  const data = { name: parsed.data.name, location: parsed.data.location, items, total };

  const existing = await prisma.checkoutDraft.findUnique({ where: { phone }, select: { status: true } });
  // A finished or dismissed one that comes back with a new cart is open again; "contacted" stays contacted
  const status = !existing || existing.status === "ORDERED" || existing.status === "DISMISSED" ? "OPEN" : existing.status;
  await prisma.checkoutDraft.upsert({
    where: { phone },
    update: { ...data, status, ...(status === "OPEN" ? { orderNumber: null } : {}) },
    create: { phone, ...data },
  });
}
