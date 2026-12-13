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
import { getT } from "@/lib/admin-lang";
import { newOrderNumber, newPublicToken } from "@/lib/orders";
import { STATUS_EVENT } from "@/lib/order-messages/config";
import { sendOrderMessage } from "@/lib/order-messages/send";
import { changeOrderStatus } from "@/lib/order-status";
import { reserveStock, restoreStock } from "@/lib/stock";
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

export async function setOrdersStatus(ids: unknown, status: unknown, note?: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const t = await getT();
  const list = parseIds(ids);
  if (!Array.isArray(list)) return list;
  const s = statusSchema.safeParse(status);
  if (!s.success) return { ok: false, message: t("Invalid status", "ভুল স্ট্যাটাস") };
  const why = typeof note === "string" ? note.trim().slice(0, 300) : "";

  const before = await prisma.order.findMany({ where: { id: { in: list } }, select: { orderNumber: true, status: true } });
  const r = await changeOrderStatus(list, s.data, { by: admin.name, note: why || null });
  refresh();
  if (r.changed.length) {
    await logActivity(admin, {
      action: "order.status",
      section: "orders",
      summary: `${r.changed.length} টি অর্ডারের স্ট্যাটাস ${s.data} করেছেন: ${listNames(r.changed)}`,
      details: { status: s.data, note: why || undefined, orders: before.filter((o) => r.changed.includes(o.orderNumber)).map((o) => ({ order: o.orderNumber, from: o.status })) },
    });
  }
  const locked = r.skipped.filter((x) => x.reason === "cancelled").length;
  const parts = [t(`${r.changed.length} orders set to ${s.data}`, `${r.changed.length} টি অর্ডার ${s.data} করা হয়েছে`)];
  if (locked) parts.push(t(`${locked} cancelled orders cannot be reopened`, `${locked} টি বাতিল অর্ডার আর বদলানো যায় না`));
  return { ok: r.changed.length > 0, message: parts.join(", ") };
}

export async function deleteOrders(ids: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const list = parseIds(ids);
  if (!Array.isArray(list)) return list;
  const t = await getT();
  const found = await prisma.order.findMany({
    where: { id: { in: list } },
    select: { id: true, orderNumber: true, customerName: true, phone: true, total: true, status: true, consignmentId: true, paidAmount: true, stockReserved: true, items: { select: { productId: true, variantId: true, quantity: true } } },
  });
  // Only orders that never went anywhere: Pending or Cancelled, not with the courier, no money taken
  const doomed = found.filter((o) => (o.status === "PENDING" || o.status === "CANCELLED") && !o.consignmentId && o.paidAmount === 0);
  const kept = found.length - doomed.length;
  if (!doomed.length) {
    return { ok: false, message: t("Only Pending or Cancelled orders that are not with the courier and have no payment can be deleted", "শুধু Pending বা Cancelled, কুরিয়ারে না যাওয়া ও টাকা জমা না হওয়া অর্ডার মোছা যায়") };
  }
  const { count } = await prisma.$transaction(async (tx) => {
    for (const o of doomed) if (o.stockReserved) await restoreStock(tx, o.items);
    return tx.order.deleteMany({ where: { id: { in: doomed.map((o) => o.id) } } });
  });
  refresh();
  await logActivity(admin, {
    action: "order.delete",
    section: "orders",
    summary: `${count} টি অর্ডার ডিলিট করেছেন: ${listNames(doomed.map((o) => o.orderNumber))}`,
    details: { orders: doomed.map((o) => ({ order: o.orderNumber, customer: o.customerName, phone: o.phone, total: o.total, status: o.status })) },
  });
  return {
    ok: true,
    message: t(`${count} orders deleted`, `${count} টি অর্ডার ডিলিট করা হয়েছে`) + (kept ? t(`, ${kept} kept (sent, paid or in progress)`, `, ${kept} টি রাখা হলো (পাঠানো, টাকা জমা বা চলমান)`) : ""),
  };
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
  paidAmount: number;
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
    // The courier collects only what is still due (advance already paid is left out)
    cod_amount: Math.max(0, order.total - order.paidAmount),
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
  const sentIds: number[] = [];
  const errors: string[] = [];
  for (const result of results) {
    const order = eligible.find((o) => o.orderNumber === result.invoice);
    if (!order) continue;
    if (result.ok) {
      sent++;
      sentIds.push(order.id);
      await prisma.order.update({
        where: { id: order.id },
        data: {
          courier: "steadfast",
          consignmentId: result.consignmentId,
          trackingCode: result.trackingCode || null,
          courierStatus: result.status,
          courierError: null,
          sentToCourierAt: new Date(),
        },
      });
    } else {
      errors.push(`${order.orderNumber}: ${result.error}`);
      await prisma.order.update({ where: { id: order.id }, data: { courierError: result.error.slice(0, 500) } });
    }
  }

  if (sentIds.length) await changeOrderStatus(sentIds, "SHIPPED", { by: admin.name, note: "Steadfast" });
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
  const moves = new Map<OrderStatus, number[]>();
  const errors: string[] = [];
  // A few requests at a time to stay gentle on the courier API
  for (let i = 0; i < orders.length; i += 5) {
    await Promise.all(
      orders.slice(i, i + 5).map(async (o) => {
        try {
          const courierStatus = await getSteadfastStatus(o.consignmentId!);
          const status = mapSteadfastStatus(courierStatus);
          await prisma.order.update({ where: { id: o.id }, data: { courierStatus, courierError: null, courierUpdatedAt: new Date() } });
          updated++;
          if (status) moves.set(status, [...(moves.get(status) ?? []), o.id]);
        } catch (err) {
          errors.push(`${o.orderNumber}: ${err instanceof Error ? err.message : "failed"}`);
        }
      }),
    );
  }
  for (const [status, list] of moves) await changeOrderStatus(list, status, { by: "Steadfast" });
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
  paymentStatus: z.enum(["UNPAID", "PARTIAL", "PAID"]),
  paidAmount: z.number("জমা টাকা সংখ্যায় লিখুন").int().min(0, "জমা টাকা ০ বা বেশি").max(1_000_000_000),
  paymentRef: z.string().trim().max(100, "Transaction reference অনেক বড়"),
  cancelReason: z.string().trim().max(300, "কারণ ৩০০ অক্ষরের মধ্যে লিখুন"),
});

export async function updateOrder(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const t = await getT();
  const parsed = orderUpdateSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;

  const existing = await prisma.order.findUnique({ where: { id: d.id } });
  if (!existing) return { ok: false, message: t("Order not found", "অর্ডার পাওয়া যায়নি") };
  if (d.discount > existing.subtotal) {
    return { ok: false, message: t("The discount cannot be more than the products' total", "ডিসকাউন্ট প্রোডাক্টের মোট দামের চেয়ে বেশি হতে পারে না") };
  }
  if (existing.status === "CANCELLED" && d.status !== "CANCELLED") {
    return { ok: false, message: t("A cancelled order cannot be reopened. Make a new order instead.", "বাতিল অর্ডার আর চালু করা যায় না। প্রয়োজনে নতুন অর্ডার করুন।") };
  }
  const total = existing.subtotal - d.discount + d.deliveryFee;
  // Paid means everything; unpaid means nothing; partial must be in between
  const paidAmount = d.paymentStatus === "PAID" ? total : d.paymentStatus === "UNPAID" ? 0 : d.paidAmount;
  if (d.paymentStatus === "PARTIAL" && (paidAmount <= 0 || paidAmount >= total)) {
    return { ok: false, message: t("For a partial payment, enter an amount above 0 and below the total", "আংশিক পেমেন্টে ০-এর বেশি আর মোট টাকার কম অঙ্ক লিখুন") };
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
    deliveryFee: d.deliveryFee,
    discount: d.discount,
    total,
    courier: d.courier || null,
    trackingCode: d.trackingCode || null,
    consignmentId: d.consignmentId || null,
    paymentStatus: d.paymentStatus,
    paidAmount,
    paymentRef: d.paymentRef || null,
  };
  await prisma.order.update({ where: { id: d.id }, data });
  if (d.status !== existing.status) {
    await changeOrderStatus([d.id], d.status, { by: admin.name, note: d.status === "CANCELLED" ? d.cancelReason : null });
  }
  const changed = changes(existing, { ...data, status: d.status });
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
  return { ok: true, message: t("Order updated", "অর্ডার আপডেট হয়েছে") };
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
  const lines: { productId: number; variantId: number | null; productName: string; variantName: string | null; imageUrl: string | null; unitPrice: number; unitCost: number | null; quantity: number; lineTotal: number }[] = [];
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
      const order = await prisma.$transaction(async (tx) => {
        // Staff orders take what is in stock and stop at zero (staff know what they have)
        await reserveStock(tx, lines, { strict: false });
        return tx.order.create({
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
          stockReserved: true,
          items: { create: lines },
          history: { create: { status: d.status, by: admin.name, note: d.source } },
        },
      });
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
        // A phone order the staff already confirmed gets the "confirmed" text, otherwise "received"
        await sendOrderMessage(made.id, STATUS_EVENT[made.status] === "ORDER_CONFIRMED" ? "ORDER_CONFIRMED" : "ORDER_PLACED");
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
