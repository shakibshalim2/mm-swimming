"use server";

import { z } from "zod";
import { prisma } from "@/lib/db";
import { normalizeBdPhone, toEnglishDigits } from "@/lib/format";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { steadfastTrackingUrl } from "@/lib/steadfast";

export type TrackedOrder = {
  orderNumber: string;
  status: "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "RETURNED" | "CANCELLED";
  createdAt: string;
  items: { name: string; variant: string | null; quantity: number; lineTotal: number }[];
  subtotal: number;
  discount: number;
  deliveryFee: number;
  total: number;
  trackingCode: string | null;
  trackingUrl: string | null;
  courierMessage: string | null;
};

export type TrackResult = { ok: true; order: TrackedOrder } | { ok: false; error: string };

const schema = z.object({
  orderNumber: z
    .string()
    .transform((v) => toEnglishDigits(v).trim().toUpperCase().replace(/\s+/g, ""))
    .pipe(z.string().regex(/^MM\d{6}-\d{4}$/, "সঠিক অর্ডার নম্বর দিন (যেমন MM261123-1234)")),
  phone: z
    .string()
    .max(30)
    .refine((v) => normalizeBdPhone(v) !== null, "অর্ডারের সময় দেওয়া মোবাইল নম্বরটি দিন"),
});

const NOT_FOUND = "এই অর্ডার নম্বর ও মোবাইল নম্বরে কোনো অর্ডার পাওয়া যায়নি। নম্বর দুটি আবার দেখে নিন।";

/** Order status for customers. Both the order number and the phone must match. */
export async function trackOrder(input: unknown): Promise<TrackResult> {
  if (!rateLimit(`track:${await clientIp()}`, 10, 10 * 60 * 1000)) {
    return { ok: false, error: "অনেকবার চেষ্টা করা হয়েছে। কিছুক্ষণ পর আবার চেষ্টা করুন।" };
  }
  const parsed = schema.safeParse(input);
  if (!parsed.success) return { ok: false, error: parsed.error.issues[0].message };

  const order = await prisma.order.findFirst({
    where: { orderNumber: parsed.data.orderNumber, phone: normalizeBdPhone(parsed.data.phone)! },
    include: { items: { select: { productName: true, variantName: true, quantity: true, lineTotal: true } } },
  });
  if (!order) return { ok: false, error: NOT_FOUND };

  return {
    ok: true,
    order: {
      orderNumber: order.orderNumber,
      status: order.status,
      createdAt: order.createdAt.toISOString(),
      items: order.items.map((i) => ({
        name: i.productName.split("|")[0].trim(),
        variant: i.variantName,
        quantity: i.quantity,
        lineTotal: i.lineTotal,
      })),
      subtotal: order.subtotal,
      discount: order.discount,
      deliveryFee: order.deliveryFee,
      total: order.total,
      trackingCode: order.trackingCode,
      trackingUrl: order.courier === "steadfast" && order.trackingCode ? steadfastTrackingUrl(order.trackingCode) : null,
      courierMessage: order.courierMessage,
    },
  };
}
