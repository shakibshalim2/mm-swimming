"use server";

import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { getSettings } from "@/lib/catalog";
import { effectivePrice, normalizeBdPhone } from "@/lib/format";
import { newOrderNumber, newPublicToken } from "@/lib/orders";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { placeOrderSchema } from "@/lib/validation";

export type PlaceOrderResult =
  | {
      ok: true;
      token: string;
      orderNumber: string;
      total: number;
      items: { id: string; name: string; price: number; quantity: number; variant: string | null }[];
    }
  | { ok: false; error: string };

export type CartLineUpdate = {
  productId: number;
  variantId: number | null;
  /** null when the product/option is hidden, deleted or out of stock */
  current: { name: string; slug: string; variantName: string | null; image: string | null; unitPrice: number } | null;
};

const syncSchema = z
  .array(z.object({ productId: z.number().int().positive(), variantId: z.number().int().positive().nullable() }))
  .max(100);

/** Latest name, price and availability for the items in a visitor's cart. */
export async function syncCart(input: unknown): Promise<CartLineUpdate[]> {
  const ip = await clientIp();
  if (!rateLimit(`cart-sync:${ip}`, 60, 60 * 1000)) return [];
  const parsed = syncSchema.safeParse(input);
  if (!parsed.success || parsed.data.length === 0) return [];

  const products = await prisma.product.findMany({
    where: { id: { in: [...new Set(parsed.data.map((i) => i.productId))] } },
    include: { variants: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });

  return parsed.data.map(({ productId, variantId }) => {
    const product = products.find((p) => p.id === productId);
    if (!product || !product.isActive || !product.inStock) return { productId, variantId, current: null };
    const hasVariants = product.variants.length > 0;
    const variant = hasVariants ? product.variants.find((v) => v.id === variantId) : null;
    // Option removed/out of stock, or the product's options changed since it was added
    if (hasVariants ? !variant || !variant.inStock : variantId !== null) {
      return { productId, variantId, current: null };
    }
    return {
      productId,
      variantId,
      current: {
        name: product.name,
        slug: product.slug,
        variantName: variant?.name ?? null,
        image: variant?.imageUrl ?? product.images[0]?.url ?? null,
        unitPrice: effectivePrice(variant ?? product),
      },
    };
  });
}

export async function placeOrder(input: unknown): Promise<PlaceOrderResult> {
  const ip = await clientIp();
  if (!rateLimit(`order:${ip}`, 5, 10 * 60 * 1000)) {
    return { ok: false, error: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন অথবা কল করুন।" };
  }

  const parsed = placeOrderSchema.safeParse(input);
  if (!parsed.success) {
    return { ok: false, error: parsed.error.issues[0]?.message ?? "তথ্য সঠিক নয়" };
  }
  const data = parsed.data;
  // Honeypot filled in: pretend success is not possible, just reject quietly
  if (data.website) return { ok: false, error: "অর্ডার করা যায়নি। আবার চেষ্টা করুন।" };

  const phone = normalizeBdPhone(data.phone)!;

  // Delivery location must be a real city -> zone -> area chain
  const zone = await prisma.zone.findFirst({
    where: { id: Number(data.zoneId), cityId: Number(data.cityId) },
    include: { city: true },
  });
  if (!zone) return { ok: false, error: "সঠিক শহর ও এলাকা নির্বাচন করুন" };
  let areaName: string | null = null;
  if (data.areaId) {
    const area = await prisma.area.findFirst({ where: { id: Number(data.areaId), zoneId: zone.id } });
    if (!area) return { ok: false, error: "সঠিক এলাকা নির্বাচন করুন" };
    areaName = area.name;
  }

  // Merge duplicate cart lines
  const merged = new Map<string, { productId: number; variantId: number | null; quantity: number }>();
  for (const item of data.items) {
    const key = `${item.productId}:${item.variantId ?? 0}`;
    const prev = merged.get(key);
    merged.set(key, { ...item, quantity: Math.min(99, (prev?.quantity ?? 0) + item.quantity) });
  }

  // Prices always come from the database, never from the browser
  const products = await prisma.product.findMany({
    where: { id: { in: [...merged.values()].map((i) => i.productId) }, isActive: true },
    include: {
      variants: true,
      images: { orderBy: { sortOrder: "asc" }, take: 1 },
    },
  });

  const lines = [];
  for (const item of merged.values()) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || !product.inStock) {
      return { ok: false, error: "কার্টের একটি প্রোডাক্ট এখন পাওয়া যাচ্ছে না। কার্ট আপডেট করে আবার চেষ্টা করুন।" };
    }
    let variant = null;
    if (product.variants.length > 0) {
      variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant || !variant.inStock) {
        return { ok: false, error: `"${product.name.split("|")[0].trim()}" এর অপশনটি পাওয়া যাচ্ছে না।` };
      }
    } else if (item.variantId !== null) {
      return { ok: false, error: "কার্ট আপডেট করে আবার চেষ্টা করুন।" };
    }
    const unitPrice = effectivePrice(variant ?? product);
    lines.push({
      productId: product.id,
      variantId: variant?.id ?? null,
      productName: product.name,
      variantName: variant?.name ?? null,
      imageUrl: variant?.imageUrl ?? product.images[0]?.url ?? null,
      unitPrice,
      quantity: item.quantity,
      lineTotal: unitPrice * item.quantity,
    });
  }

  const settings = await getSettings();
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  const deliveryFee = zone.city.insideDhaka
    ? settings.deliveryFeeInsideDhaka
    : settings.deliveryFeeOutsideDhaka;
  // Database stores amounts as 32-bit integers; such a huge order needs a phone call anyway
  if (subtotal + deliveryFee > 1_000_000_000) {
    return { ok: false, error: "অর্ডারের পরিমাণ অনেক বেশি। অনুগ্রহ করে আমাদের কল করুন।" };
  }
  const token = newPublicToken();

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const order = await prisma.order.create({
        data: {
          orderNumber: newOrderNumber(),
          publicToken: token,
          customerName: data.name,
          phone,
          email: data.email || null,
          cityName: zone.city.name,
          zoneName: zone.name,
          areaName,
          address: data.address,
          note: data.note || null,
          subtotal,
          deliveryFee,
          total: subtotal + deliveryFee,
          items: { create: lines },
        },
      });
      return {
        ok: true,
        token,
        orderNumber: order.orderNumber,
        total: order.total,
        items: lines.map((l) => ({
          id: String(l.productId),
          name: l.productName,
          price: l.unitPrice,
          quantity: l.quantity,
          variant: l.variantName,
        })),
      };
    } catch (err) {
      // Order number already used: try another one
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
      console.error("placeOrder failed", err);
      return { ok: false, error: "অর্ডার করা যায়নি। আবার চেষ্টা করুন অথবা কল করুন।" };
    }
  }
  return { ok: false, error: "অর্ডার করা যায়নি। আবার চেষ্টা করুন।" };
}
