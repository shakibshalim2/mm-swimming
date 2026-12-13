"use server";

import { after } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { ensureCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/db";
import { getCheckoutSuggestions, getSettings, type ProductCardData } from "@/lib/catalog";
import { validateCoupon } from "@/lib/coupons";
import { effectivePrice, normalizeBdPhone } from "@/lib/format";
import { newOrderNumber, newPublicToken } from "@/lib/orders";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendOrderMessage } from "@/lib/order-messages/send";
import { OutOfStockError, reserveStock } from "@/lib/stock";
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

export type ApplyCouponResult = { ok: true; code: string; discount: number } | { ok: false; error: string };

/** Coupon code, payment choice and bKash details sent with the order (checked here, never trusted). */
const extrasSchema = z.object({
  couponCode: z.string().trim().max(40).optional().default(""),
  paymentMethod: z.enum(["COD", "BKASH"]).optional().default("COD"),
  bkashSender: z.string().trim().max(30).optional().default(""),
  bkashTrxId: z.string().trim().max(30).optional().default(""),
});

const couponInputSchema = z.object({
  code: z.string().trim().min(1).max(40),
  items: z
    .array(z.object({ productId: z.number().int().positive(), variantId: z.number().int().positive().nullable(), quantity: z.number().int().min(1).max(99) }))
    .min(1)
    .max(100),
});

/** Products subtotal from database prices (null if an item is unavailable). */
async function subtotalOf(items: { productId: number; variantId: number | null; quantity: number }[]): Promise<number | null> {
  const products = await prisma.product.findMany({
    where: { id: { in: [...new Set(items.map((i) => i.productId))] }, isActive: true },
    include: { variants: true },
  });
  let sum = 0;
  for (const item of items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product || !product.inStock) return null;
    const variant = product.variants.length ? product.variants.find((v) => v.id === item.variantId) : null;
    if (product.variants.length && (!variant || !variant.inStock)) return null;
    sum += effectivePrice(variant ?? product) * Math.min(99, item.quantity);
  }
  return sum;
}

/** "Apply" button on the checkout page: checks the code against the cart, prices from the database. */
export async function applyCoupon(input: unknown): Promise<ApplyCouponResult> {
  const ip = await clientIp();
  if (!rateLimit(`coupon:${ip}`, 10, 10 * 60 * 1000)) return { ok: false, error: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" };
  const parsed = couponInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: "কুপন কোড লিখুন" };
  const subtotal = await subtotalOf(parsed.data.items);
  if (subtotal === null) return { ok: false, error: "কার্ট আপডেট করে আবার চেষ্টা করুন।" };
  const check = await validateCoupon(parsed.data.code, subtotal);
  return check.ok ? { ok: true, code: check.coupon.code, discount: check.discount } : { ok: false, error: check.error };
}

class CouponLimitError extends Error {}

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
  const extras = extrasSchema.safeParse(input);
  if (!extras.success) return { ok: false, error: "পেমেন্টের তথ্য সঠিক নয়" };
  const { couponCode, paymentMethod } = extras.data;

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

  const lines: {
    productId: number;
    variantId: number | null;
    productName: string;
    variantName: string | null;
    imageUrl: string | null;
    unitPrice: number;
    unitCost: number | null;
    quantity: number;
    lineTotal: number;
  }[] = [];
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
      unitCost: variant?.costPrice ?? product.costPrice ?? null,
      quantity: item.quantity,
      lineTotal: unitPrice * item.quantity,
    });
  }

  const settings = await getSettings();
  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  const deliveryFee = zone.city.insideDhaka
    ? settings.deliveryFeeInsideDhaka
    : settings.deliveryFeeOutsideDhaka;

  // bKash Send Money: only when the shop switched it on; never PIN/OTP, just the sender number + TrxID
  let bkashSender: string | null = null;
  let bkashTrxId: string | null = null;
  if (paymentMethod === "BKASH") {
    if (!settings.bkashEnabled || !settings.bkashNumber) return { ok: false, error: "bKash পেমেন্ট এখন চালু নেই। Cash on Delivery বেছে নিন।" };
    bkashSender = normalizeBdPhone(extras.data.bkashSender);
    if (!bkashSender) return { ok: false, error: "যে bKash নম্বর থেকে টাকা পাঠিয়েছেন সেটি সঠিকভাবে লিখুন" };
    bkashTrxId = extras.data.bkashTrxId.toUpperCase().replace(/\s+/g, "");
    if (!/^[A-Z0-9]{8,12}$/.test(bkashTrxId)) return { ok: false, error: "bKash Transaction ID (TrxID) সঠিকভাবে লিখুন" };
  }

  // Coupon is re-checked here with database prices; the browser's discount is never used
  let discount = 0;
  let coupon: { id: number; code: string; usageLimit: number | null } | null = null;
  if (couponCode) {
    const check = await validateCoupon(couponCode, subtotal);
    if (!check.ok) return { ok: false, error: check.error };
    discount = check.discount;
    coupon = { id: check.coupon.id, code: check.coupon.code, usageLimit: check.coupon.usageLimit };
  }
  const total = subtotal - discount + deliveryFee;

  // Database stores amounts as 32-bit integers; such a huge order needs a phone call anyway
  if (subtotal + deliveryFee > 1_000_000_000) {
    return { ok: false, error: "অর্ডারের পরিমাণ অনেক বেশি। অনুগ্রহ করে আমাদের কল করুন।" };
  }
  const token = newPublicToken();

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const order = await prisma.$transaction(async (tx) => {
        if (coupon) {
          // Count the use only while uses are left (two buyers can't take the last one)
          const used = await tx.coupon.updateMany({
            where: { id: coupon.id, ...(coupon.usageLimit !== null ? { usedCount: { lt: coupon.usageLimit } } : {}) },
            data: { usedCount: { increment: 1 } },
          });
          if (used.count === 0) throw new CouponLimitError();
        }
        // Take the stock now, so two buyers can't both get the last piece
        await reserveStock(tx, lines.map((l) => ({ ...l, name: l.productName.split("|")[0].trim() })), { strict: true });
        return tx.order.create({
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
          discount,
          couponCode: coupon?.code ?? null,
          deliveryFee,
          total,
          paymentMethod,
          bkashSender,
          bkashTrxId,
          stockReserved: true,
          items: { create: lines },
          history: { create: { status: "PENDING", by: "Customer" } },
        },
      });
      });
      // Account for this phone number (login later with an SMS code) + order SMS, after the response is sent
      const placed = { id: order.id, phone, name: data.name, orderNumber: order.orderNumber };
      after(async () => {
        // The phone's unfinished checkout (if any) is now an order
        await prisma.checkoutDraft.updateMany({ where: { phone: placed.phone }, data: { status: "ORDERED", orderNumber: placed.orderNumber } }).catch(() => {});
        await ensureCustomer(placed.phone, placed.name).catch((e) => console.error("ensureCustomer failed", e));
        await sendOrderMessage(placed.id, "ORDER_PLACED");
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
      if (err instanceof CouponLimitError) return { ok: false, error: "কুপন ব্যবহারের সীমা শেষ" };
      if (err instanceof OutOfStockError) {
        return {
          ok: false,
          error: err.left > 0 ? `দুঃখিত, "${err.productName}" এখন মাত্র ${err.left}টি আছে। পরিমাণ কমিয়ে আবার চেষ্টা করুন।` : `দুঃখিত, "${err.productName}" এইমাত্র স্টক শেষ হয়ে গেছে।`,
        };
      }
      // Order number already used: try another one
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
      console.error("placeOrder failed", err);
      return { ok: false, error: "অর্ডার করা যায়নি। আবার চেষ্টা করুন অথবা কল করুন।" };
    }
  }
  return { ok: false, error: "অর্ডার করা যায়নি। আবার চেষ্টা করুন।" };
}

/** Products to suggest under the checkout form, based on what is in the cart. */
export async function checkoutSuggestions(ids: unknown): Promise<ProductCardData[]> {
  const parsed = z.array(z.number().int().positive()).max(50).safeParse(ids);
  if (!parsed.success || !parsed.data.length) return [];
  return getCheckoutSuggestions([...new Set(parsed.data)].sort((a, b) => a - b));
}
