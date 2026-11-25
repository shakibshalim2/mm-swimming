import "server-only";
import type { Coupon } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";

/** Coupon codes are stored and compared in UPPER CASE, letters/digits/dash only. */
export const COUPON_CODE = /^[A-Z0-9-]{3,30}$/;
export const normalizeCode = (code: string) => code.trim().toUpperCase().replace(/\s+/g, "");

export type CouponCheck = { ok: true; discount: number; coupon: Coupon } | { ok: false; error: string };

/** Discount on the products subtotal (never on delivery). */
export function discountFor(c: Pick<Coupon, "type" | "value" | "maxDiscount">, subtotal: number): number {
  const raw = c.type === "FIXED" ? c.value : Math.floor((subtotal * c.value) / 100);
  const capped = c.type === "PERCENT" && c.maxDiscount ? Math.min(raw, c.maxDiscount) : raw;
  return Math.max(0, Math.min(capped, subtotal));
}

/** Checks a code against the cart subtotal. Used for the Apply button and again when the order is placed. */
export async function validateCoupon(code: string, subtotal: number, now = new Date()): Promise<CouponCheck> {
  const clean = normalizeCode(code);
  if (!COUPON_CODE.test(clean)) return { ok: false, error: "কুপন পাওয়া যায়নি" };
  const coupon = await prisma.coupon.findUnique({ where: { code: clean } });
  if (!coupon || !coupon.isActive) return { ok: false, error: "কুপন পাওয়া যায়নি" };
  if (coupon.startsAt && coupon.startsAt > now) return { ok: false, error: "কুপনটি এখনো চালু হয়নি" };
  if (coupon.endsAt && coupon.endsAt < now) return { ok: false, error: "কুপনের মেয়াদ শেষ" };
  if (coupon.usageLimit !== null && coupon.usedCount >= coupon.usageLimit) return { ok: false, error: "কুপন ব্যবহারের সীমা শেষ" };
  if (subtotal < coupon.minOrder) return { ok: false, error: `সর্বনিম্ন ৳${coupon.minOrder.toLocaleString("en-IN")} অর্ডারে প্রযোজ্য` };
  const discount = discountFor(coupon, subtotal);
  if (discount <= 0) return { ok: false, error: "কুপন পাওয়া যায়নি" };
  return { ok: true, discount, coupon };
}
