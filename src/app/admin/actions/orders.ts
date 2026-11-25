"use server";

import { refresh } from "next/cache";
import { after } from "next/server";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { OrderSource, OrderStatus } from "@/generated/prisma/enums";
import { changes, fieldList, listNames, logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { ensureCustomer } from "@/lib/customer-auth";
import { prisma } from "@/lib/db";
import { normalizeBdPhone } from "@/lib/format";
import { steadfastReady } from "@/lib/integrations";
import { newOrderNumber, newPublicToken } from "@/lib/orders";
import { sendDeliveredSms, sendOrderPlacedSms } from "@/lib/sms";
import {
  createSteadfastBulk,
  createSteadfastOrder,
  getSteadfastStatus,
  type SteadfastOrder,
  mapSteadfastStatus,
} from "@/lib/steadfast";

export type ActionResult = { ok: boolean; message: string; details?: string[] };

const idsSchema = z.array(z.number().int().positive()).min(1, "কোনো অর্ডার সিলেক্ট করা হয়নি").max(1000);
const statusSchema = z.enum(OrderStatus);

function parseIds(ids: unknown): number[] | ActionResult {
  const parsed = idsSchema.safeParse(ids);
  return parsed.success ? parsed.data : { ok: false, message: parsed.error.issues[0].message };
}

export async function setOrdersStatus(ids: unknown, status: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const list = parseIds(ids);
  if (!Array.isArray(list)) return list;
  const s = statusSchema.safeParse(status);
  if (!s.success) return { ok: false, message: "Invalid status" };

  const before = await prisma.order.findMany({ where: { id: { in: list } }, select: { orderNumber: true, status: true } });
  const { count } = await prisma.order.updateMany({ where: { id: { in: list } }, data: { status: s.data } });
  if (s.data === "DELIVERED") after(() => sendDeliveredSms(list).catch((e) => console.error("delivered SMS failed", e)));
  refresh();
  await logActivity(admin, {
    action: "order.status",
    section: "orders",
    summary: `${count} টি অর্ডারের স্ট্যাটাস ${s.data} করেছেন: ${listNames(before.map((o) => o.orderNumber))}`,
    details: { status: s.data, orders: before.map((o) => ({ order: o.orderNumber, from: o.status })) },
  });
  return { ok: true, message: `${count} টি অর্ডার ${s.data} করা হয়েছে` };
}

export async function deleteOrders(ids: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const list = parseIds(ids);
  if (!Array.isArray(list)) return list;
  const doomed = await prisma.order.findMany({
    where: { id: { in: list } },
    select: { orderNumber: true, customerName: true, phone: true, total: true, status: true },
  });
  const { count } = await prisma.order.deleteMany({ where: { id: { in: list } } });
  refresh();
  await logActivity(admin, {
    action: "order.delete",
    section: "orders",
    summary: `${count} টি অর্ডার ডিলিট করেছেন: ${listNames(doomed.map((o) => o.orderNumber))}`,
    details: { orders: doomed },
  });
  return { ok: true, message: `${count} টি অর্ডার ডিলিট করা হয়েছে` };
}

function toSteadfast(order: {
  orderNumber: string;
  customerName: string;
  phone: string;
  email: string | null;
  address: string;
  areaName: string | null;
  zoneName: string;
  cityName: string;
  total: number;
  note: string | null;
  items: { productName: string; variantName: string | null; quantity: number }[];
}): SteadfastOrder {
  // One line, no repeated spaces; Steadfast allows at most 250 characters
  const address = [order.address, order.areaName, order.zoneName, order.cityName]
    .filter(Boolean)
    .join(", ")
    .replace(/\s*\n+\s*/g, ", ")
    .replace(/\s+/g, " ")
    .slice(0, 250);
  const items = order.items
    .map((i) => `${i.productName.split("|")[0].trim()}${i.variantName ? ` (${i.variantName})` : ""} x${i.quantity}`)
    .join(", ")
    .slice(0, 250);
  return {
    invoice: order.orderNumber,
    recipient_name: order.customerName.slice(0, 100),
    recipient_phone: order.phone,
    recipient_address: address,
    cod_amount: order.total,
    note: order.note?.replace(/\s+/g, " ").trim().slice(0, 250) || undefined,
    item_description: items,
    ...(order.email ? { recipient_email: order.email } : {}),
  };
}

/** Sends the selected orders to Steadfast. Orders already sent, cancelled or delivered are skipped. */
export async function sendToSteadfast(ids: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const list = parseIds(ids);
  if (!Array.isArray(list)) return list;
  if (!(await steadfastReady())) {
    return { ok: false, message: "Steadfast API key সেট করা নেই (Admin → Integrations)" };
  }

  const orders = await prisma.order.findMany({
    where: { id: { in: list } },
    include: { items: { select: { productName: true, variantName: true, quantity: true } } },
  });
  const eligible = orders.filter(
    (o) => !o.consignmentId && !["CANCELLED", "DELIVERED", "RETURNED"].includes(o.status),
  );
  const skipped = orders.length - eligible.length;
  if (eligible.length === 0) {
    return { ok: false, message: "সিলেক্ট করা অর্ডারগুলো আগেই পাঠানো হয়েছে অথবা বাতিল/ডেলিভারড" };
  }

  const payloads = eligible.map(toSteadfast);
  const results =
    payloads.length === 1 ? [await createSteadfastOrder(payloads[0])] : await createSteadfastBulk(payloads);

  let sent = 0;
  const errors: string[] = [];
  for (const result of results) {
    const order = eligible.find((o) => o.orderNumber === result.invoice);
    if (!order) continue;
    if (result.ok) {
      sent++;
      await prisma.order.update({
        where: { id: order.id },
        data: {
          courier: "steadfast",
          consignmentId: result.consignmentId,
          trackingCode: result.trackingCode || null,
          courierStatus: result.status,
          courierError: null,
          sentToCourierAt: new Date(),
          status: "SHIPPED",
        },
      });
    } else {
      errors.push(`${order.orderNumber}: ${result.error}`);
      await prisma.order.update({ where: { id: order.id }, data: { courierError: result.error.slice(0, 500) } });
    }
  }

  await logActivity(admin, {
    action: "order.courier_send",
    section: "orders",
    summary: `Steadfast-এ পাঠিয়েছেন: ${sent} টি সফল${errors.length ? `, ${errors.length} টি ব্যর্থ` : ""}`,
    details: { orders: eligible.map((o) => o.orderNumber), errors },
  });
  refresh();
  const parts = [`${sent} টি Steadfast-এ পাঠানো হয়েছে`];
  if (errors.length) parts.push(`${errors.length} টি ব্যর্থ`);
  if (skipped) parts.push(`${skipped} টি বাদ (আগেই পাঠানো/বাতিল)`);
  return { ok: errors.length === 0, message: parts.join(", "), details: errors.slice(0, 20) };
}

export async function syncCourierStatus(ids: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const list = parseIds(ids);
  if (!Array.isArray(list)) return list;
  if (!(await steadfastReady())) return { ok: false, message: "Steadfast API key সেট করা নেই (Admin → Integrations)" };

  const orders = await prisma.order.findMany({
    where: { id: { in: list }, courier: "steadfast", consignmentId: { not: null } },
    select: { id: true, orderNumber: true, consignmentId: true },
  });
  if (orders.length === 0) return { ok: false, message: "সিলেক্ট করা অর্ডারের কোনোটি Steadfast-এ পাঠানো হয়নি" };

  let updated = 0;
  const delivered: number[] = [];
  const errors: string[] = [];
  // A few requests at a time to stay gentle on the courier API
  for (let i = 0; i < orders.length; i += 5) {
    await Promise.all(
      orders.slice(i, i + 5).map(async (o) => {
        try {
          const courierStatus = await getSteadfastStatus(o.consignmentId!);
          const status = mapSteadfastStatus(courierStatus);
          await prisma.order.update({
            where: { id: o.id },
            data: { courierStatus, courierError: null, ...(status ? { status } : {}) },
          });
          updated++;
          if (status === "DELIVERED") delivered.push(o.id);
        } catch (err) {
          errors.push(`${o.orderNumber}: ${err instanceof Error ? err.message : "failed"}`);
        }
      }),
    );
  }
  if (delivered.length) after(() => sendDeliveredSms(delivered).catch((e) => console.error("delivered SMS failed", e)));
  refresh();
  await logActivity(admin, {
    action: "order.courier_sync",
    section: "orders",
    summary: `${updated} টি অর্ডারের কুরিয়ার স্ট্যাটাস sync করেছেন`,
    details: { orders: orders.map((o) => o.orderNumber) },
  });
  return {
    ok: errors.length === 0,
    message: `${updated} টি অর্ডারের কুরিয়ার স্ট্যাটাস আপডেট হয়েছে${errors.length ? `, ${errors.length} টি ব্যর্থ` : ""}`,
    details: errors.slice(0, 20),
  };
}

const orderUpdateSchema = z.object({
  id: z.number().int().positive(),
  customerName: z.string().trim().min(2, "কাস্টমারের নাম লিখুন").max(100, "নাম অনেক বড়"),
  phone: z.string().trim().refine((v) => normalizeBdPhone(v) !== null, "সঠিক মোবাইল নম্বর দিন"),
  email: z.union([z.literal(""), z.email("সঠিক ইমেইল দিন").max(150, "ইমেইল অনেক বড়")]),
  cityName: z.string().trim().min(1, "শহর লিখুন").max(100, "শহরের নাম অনেক বড়"),
  zoneName: z.string().trim().min(1, "এলাকা/থানা লিখুন").max(100, "এলাকার নাম অনেক বড়"),
  areaName: z.string().trim().max(100, "এরিয়ার নাম অনেক বড়"),
  address: z.string().trim().min(3, "ঠিকানা লিখুন").max(300, "ঠিকানা অনেক বড়"),
  note: z.string().trim().max(500, "নোট অনেক বড়"),
  adminNote: z.string().trim().max(1000, "Admin note অনেক বড়"),
  status: statusSchema,
  deliveryFee: z
    .number("ডেলিভারি চার্জ সংখ্যায় লিখুন")
    .int("ডেলিভারি চার্জ পূর্ণ সংখ্যা হতে হবে")
    .min(0, "ডেলিভারি চার্জ ০ বা তার বেশি")
    .max(100000, "ডেলিভারি চার্জ অনেক বেশি"),
  discount: z.number("ডিসকাউন্ট সংখ্যায় লিখুন").int().min(0, "ডিসকাউন্ট ০ বা বেশি").max(100_000_000),
  courier: z.string().trim().max(50, "Courier নাম অনেক বড়"),
  trackingCode: z.string().trim().max(100, "Tracking code অনেক বড়"),
  consignmentId: z.string().trim().max(100, "Consignment ID অনেক বড়"),
});

export async function updateOrder(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = orderUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;

  const existing = await prisma.order.findUnique({ where: { id: d.id } });
  if (!existing) return { ok: false, message: "অর্ডার পাওয়া যায়নি" };
  if (d.discount > existing.subtotal) {
    return { ok: false, message: "ডিসকাউন্ট প্রোডাক্টের মোট দামের চেয়ে বেশি হতে পারে না" };
  }

  const data = {
    customerName: d.customerName,
    phone: normalizeBdPhone(d.phone)!,
    email: d.email || null,
    cityName: d.cityName,
    zoneName: d.zoneName,
    areaName: d.areaName || null,
    address: d.address,
    note: d.note || null,
    adminNote: d.adminNote || null,
    status: d.status,
    deliveryFee: d.deliveryFee,
    discount: d.discount,
    total: existing.subtotal - d.discount + d.deliveryFee,
    courier: d.courier || null,
    trackingCode: d.trackingCode || null,
    consignmentId: d.consignmentId || null,
  };
  await prisma.order.update({ where: { id: d.id }, data });
  if (d.status === "DELIVERED" && existing.status !== "DELIVERED") after(() => sendDeliveredSms([d.id]).catch((e) => console.error("delivered SMS failed", e)));
  const changed = changes(existing, data);
  if (changed) {
    await logActivity(admin, {
      action: "order.update",
      section: "orders",
      entityId: existing.orderNumber,
      summary: `অর্ডার ${existing.orderNumber} এডিট করেছেন (${fieldList(changed)})`,
      details: changed,
    });
  }
  refresh();
  return { ok: true, message: "অর্ডার আপডেট হয়েছে" };
}

const manualOrderSchema = z.object({
  customerName: z.string().trim().min(2, "কাস্টমারের নাম লিখুন").max(100, "নাম অনেক বড়"),
  phone: z.string().trim().max(30).refine((v) => normalizeBdPhone(v) !== null, "সঠিক মোবাইল নম্বর দিন"),
  email: z.union([z.literal(""), z.email("সঠিক ইমেইল দিন").max(150)]),
  cityId: z.number("জেলা/শহর নির্বাচন করুন").int().positive("জেলা/শহর নির্বাচন করুন"),
  zoneId: z.number("থানা/জোন নির্বাচন করুন").int().positive("থানা/জোন নির্বাচন করুন"),
  areaId: z.number().int().positive().nullable(),
  address: z.string().trim().min(3, "ঠিকানা লিখুন").max(200, "ঠিকানা ২০০ অক্ষরের মধ্যে লিখুন"),
  note: z.string().trim().max(500, "নোট অনেক বড়"),
  adminNote: z.string().trim().max(1000, "Admin note অনেক বড়"),
  source: z.enum(OrderSource),
  status: z.enum(["PENDING", "CONFIRMED", "PROCESSING"]),
  deliveryFee: z.number("ডেলিভারি চার্জ লিখুন").int().min(0, "ডেলিভারি চার্জ ০ বা বেশি").max(100000, "ডেলিভারি চার্জ অনেক বেশি"),
  discount: z.number("ডিসকাউন্ট লিখুন").int().min(0, "ডিসকাউন্ট ০ বা বেশি").max(100_000_000),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive(),
        variantId: z.number().int().positive().nullable(),
        quantity: z.number("পরিমাণ লিখুন").int().min(1, "পরিমাণ কমপক্ষে ১").max(999, "পরিমাণ অনেক বেশি"),
        unitPrice: z.number("দাম লিখুন").int().min(0, "দাম ০ বা বেশি").max(10_000_000, "দাম অনেক বেশি"),
      }),
    )
    .min(1, "কমপক্ষে একটি প্রোডাক্ট যোগ করুন")
    .max(50, "সর্বোচ্চ ৫০টি লাইন"),
});

export type ManualOrderInput = z.input<typeof manualOrderSchema>;

/** Order taken by phone / WhatsApp / Facebook and entered by staff. */
export async function createManualOrder(input: unknown): Promise<ActionResult & { id?: number }> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = manualOrderSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;

  const zone = await prisma.zone.findFirst({ where: { id: d.zoneId, cityId: d.cityId }, include: { city: true } });
  if (!zone) return { ok: false, message: "সঠিক শহর ও থানা নির্বাচন করুন" };
  let areaName: string | null = null;
  if (d.areaId) {
    const area = await prisma.area.findFirst({ where: { id: d.areaId, zoneId: zone.id } });
    if (!area) return { ok: false, message: "সঠিক এলাকা নির্বাচন করুন" };
    areaName = area.name;
  }

  // Staff may sell hidden products too, but the product/option must exist
  const products = await prisma.product.findMany({
    where: { id: { in: d.items.map((i) => i.productId) } },
    include: { variants: true, images: { orderBy: { sortOrder: "asc" }, take: 1 } },
  });
  const lines = [];
  for (const item of d.items) {
    const product = products.find((p) => p.id === item.productId);
    if (!product) return { ok: false, message: "একটি প্রোডাক্ট পাওয়া যায়নি, পেজ রিফ্রেশ করুন" };
    const name = product.name.split("|")[0].trim();
    let variant = null;
    if (product.variants.length > 0) {
      variant = product.variants.find((v) => v.id === item.variantId);
      if (!variant) return { ok: false, message: `"${name}" এর অপশন নির্বাচন করুন` };
    } else if (item.variantId !== null) {
      return { ok: false, message: `"${name}" এর কোনো অপশন নেই` };
    }
    lines.push({
      productId: product.id,
      variantId: variant?.id ?? null,
      productName: product.name,
      variantName: variant?.name ?? null,
      imageUrl: variant?.imageUrl ?? product.images[0]?.url ?? null,
      unitPrice: item.unitPrice,
      unitCost: variant?.costPrice ?? product.costPrice ?? null,
      quantity: item.quantity,
      lineTotal: item.unitPrice * item.quantity,
    });
  }

  const subtotal = lines.reduce((n, l) => n + l.lineTotal, 0);
  if (d.discount > subtotal) return { ok: false, message: "ডিসকাউন্ট প্রোডাক্টের মোট দামের চেয়ে বেশি হতে পারে না" };
  const total = subtotal - d.discount + d.deliveryFee;
  if (total > 1_000_000_000) return { ok: false, message: "মোট টাকার পরিমাণ অনেক বেশি" };

  for (let attempt = 0; attempt < 5; attempt++) {
    try {
      const order = await prisma.order.create({
        data: {
          orderNumber: newOrderNumber(),
          publicToken: newPublicToken(),
          customerName: d.customerName,
          phone: normalizeBdPhone(d.phone)!,
          email: d.email || null,
          cityName: zone.city.name,
          zoneName: zone.name,
          areaName,
          address: d.address,
          note: d.note || null,
          adminNote: d.adminNote || null,
          source: d.source,
          status: d.status,
          subtotal,
          discount: d.discount,
          deliveryFee: d.deliveryFee,
          total,
          items: { create: lines },
        },
      });
      await logActivity(admin, {
        action: "order.create",
        section: "orders",
        entityId: order.orderNumber,
        summary: `নতুন অর্ডার ${order.orderNumber} তৈরি করেছেন (${d.customerName}, ৳${total})`,
        details: { source: d.source, status: d.status, total, discount: d.discount, items: lines.map((l) => `${l.productName.split("|")[0].trim()} x${l.quantity}`) },
      });
      // Phone/WhatsApp orders get an account and the order SMS too
      const made = { id: order.id, phone: order.phone, name: order.customerName, status: order.status };
      after(async () => {
        await ensureCustomer(made.phone, made.name).catch((e) => console.error("ensureCustomer failed", e));
        if (made.status === "DELIVERED") await sendDeliveredSms([made.id]).catch(() => {});
        else if (made.status !== "CANCELLED") await sendOrderPlacedSms(made.id).catch((e) => console.error("order SMS failed", e));
      });
      refresh();
      return { ok: true, message: `অর্ডার ${order.orderNumber} তৈরি হয়েছে`, id: order.id };
    } catch (err) {
      if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") continue;
      throw err;
    }
  }
  return { ok: false, message: "অর্ডার তৈরি করা যায়নি, আবার চেষ্টা করুন" };
}
