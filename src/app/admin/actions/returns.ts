"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { getT } from "@/lib/admin-lang";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { changeOrderStatus, queueMessages } from "@/lib/order-status";
import { restoreStock } from "@/lib/stock";
import type { ActionResult } from "./orders";

/** Days the shop gives itself to pay a refund; after that it shows red. */
const REFUND_DAYS = 10;

const returnSchema = z.object({
  orderId: z.number().int().positive(),
  reason: z.string().trim().min(2, "ফেরতের কারণ লিখুন").max(200, "কারণ ২০০ অক্ষরের মধ্যে লিখুন"),
  note: z.string().trim().max(500, "নোট অনেক বড়"),
  refundAmount: z.number("ফেরতের টাকা সংখ্যায় লিখুন").int().min(0, "ফেরতের টাকা ০ বা বেশি").max(1_000_000_000),
  items: z
    .array(z.object({ orderItemId: z.number().int().positive(), quantity: z.number().int().min(0).max(999), good: z.boolean() }))
    .max(50),
});

/** Records goods that came back: good pieces go back into stock; money to pay back is tracked until paid. */
export async function recordReturn(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const t = await getT();
  const parsed = returnSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;
  const lines = d.items.filter((i) => i.quantity > 0);
  if (!lines.length) return { ok: false, message: t("Enter how many pieces came back", "কত পিস ফেরত এসেছে লিখুন") };

  const order = await prisma.order.findUnique({
    where: { id: d.orderId },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      total: true,
      items: { select: { id: true, productId: true, variantId: true, quantity: true, productName: true, returnItems: { select: { quantity: true } } } },
      _count: { select: { returns: true } },
    },
  });
  if (!order) return { ok: false, message: t("Order not found", "অর্ডার পাওয়া যায়নি") };
  if (!["SHIPPED", "DELIVERED", "RETURNED"].includes(order.status)) {
    return { ok: false, message: t("Returns can be recorded only for shipped or delivered orders", "শুধু Shipped বা Delivered অর্ডারের ফেরত লেখা যায়") };
  }
  const left = new Map(order.items.map((i) => [i.id, i.quantity - i.returnItems.reduce((n, r) => n + r.quantity, 0)]));
  for (const l of lines) {
    if (!left.has(l.orderItemId)) return { ok: false, message: t("Refresh the page and try again", "পেজ রিফ্রেশ করে আবার চেষ্টা করুন") };
    if (l.quantity > (left.get(l.orderItemId) ?? 0)) {
      return { ok: false, message: t("More pieces than were ordered (or already returned)", "অর্ডারের (বা আগে ফেরত আসা) পিসের চেয়ে বেশি লেখা হয়েছে") };
    }
  }
  if (d.refundAmount > order.total) return { ok: false, message: t("The refund cannot be more than the order total", "ফেরতের টাকা অর্ডারের মোটের চেয়ে বেশি হতে পারে না") };

  const reference = `RET-${order.orderNumber}-${order._count.returns + 1}`;
  await prisma.$transaction(async (tx) => {
    await tx.orderReturn.create({
      data: {
        reference,
        orderId: order.id,
        reason: d.reason,
        note: d.note || null,
        refundAmount: d.refundAmount,
        refundStatus: d.refundAmount > 0 ? "DUE" : "NONE",
        refundDueAt: d.refundAmount > 0 ? new Date(Date.now() + REFUND_DAYS * 86_400_000) : null,
        createdBy: admin.name,
        items: { create: lines.map((l) => ({ orderItemId: l.orderItemId, quantity: l.quantity, restocked: l.good })) },
      },
    });
    const good = lines.filter((l) => l.good).map((l) => ({ ...order.items.find((i) => i.id === l.orderItemId)!, quantity: l.quantity }));
    if (good.length) await restoreStock(tx, good);
  });

  // Everything came back: the order becomes Returned
  const allBack = order.items.every((i) => (left.get(i.id) ?? 0) - (lines.find((l) => l.orderItemId === i.id)?.quantity ?? 0) <= 0);
  if (allBack && order.status !== "RETURNED") await changeOrderStatus([order.id], "RETURNED", { by: admin.name, note: d.reason });

  await logActivity(admin, {
    action: "order.return",
    section: "orders",
    entityId: order.orderNumber,
    summary: `অর্ডার ${order.orderNumber}-এর ফেরত লিখেছেন (${reference})${d.refundAmount ? `, ফেরত দিতে হবে ৳${d.refundAmount}` : ""}`,
    details: { reference, reason: d.reason, refund: d.refundAmount, items: lines.map((l) => `${order.items.find((i) => i.id === l.orderItemId)?.productName.split("|")[0].trim()} x${l.quantity}${l.good ? " (stock)" : " (damaged)"}`) },
  });
  refresh();
  return { ok: true, message: t(`Return ${reference} recorded`, `ফেরত ${reference} লেখা হয়েছে`) };
}

const refundSchema = z.object({
  returnId: z.number().int().positive(),
  method: z.string().trim().min(2, "কীভাবে টাকা দিলেন লিখুন").max(50),
  ref: z.string().trim().max(100),
});

/** The money for a return has been paid back to the customer. */
export async function markRefundPaid(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("orders");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const t = await getT();
  const parsed = refundSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;
  const ret = await prisma.orderReturn.findUnique({ where: { id: d.returnId }, select: { id: true, reference: true, refundStatus: true, refundAmount: true, orderId: true } });
  if (!ret) return { ok: false, message: t("Return not found", "ফেরত পাওয়া যায়নি") };
  if (ret.refundStatus !== "DUE") return { ok: false, message: t("Nothing is due for this return", "এই ফেরতে কোনো টাকা বাকি নেই") };

  const done = await prisma.orderReturn.updateMany({
    where: { id: ret.id, refundStatus: "DUE" },
    data: { refundStatus: "PAID", refundedAt: new Date(), refundMethod: d.method, refundRef: d.ref || null },
  });
  if (!done.count) return { ok: false, message: t("Already marked as paid", "আগেই পরিশোধ করা হয়েছে") };
  queueMessages([ret.orderId], "ORDER_REFUNDED", { repeat: true });
  await logActivity(admin, {
    action: "order.refund",
    section: "orders",
    entityId: ret.reference,
    summary: `${ret.reference}: ৳${ret.refundAmount} ফেরত দিয়েছেন (${d.method}${d.ref ? `, ${d.ref}` : ""})`,
  });
  refresh();
  return { ok: true, message: t("Refund marked as paid", "টাকা ফেরত দেওয়া হয়েছে") };
}
