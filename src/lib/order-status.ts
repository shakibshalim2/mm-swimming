import "server-only";
import { after } from "next/server";
import type { OrderStatus } from "@/generated/prisma/enums";
import { prisma } from "@/lib/db";
import { STATUS_EVENT, type OrderMessageEvent } from "@/lib/order-messages/config";
import { sendOrderMessage } from "@/lib/order-messages/send";
import { restoreStock } from "@/lib/stock";

/** Orders that are still moving (not finished). */
export const OPEN_STATUSES: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"];

/** Sends step messages after the response, so a slow SMS gateway never delays the admin. */
export function queueMessages(orderIds: number[], event: OrderMessageEvent | undefined, opts?: { force?: boolean; repeat?: boolean }) {
  if (!event || !orderIds.length) return;
  after(async () => {
    for (const id of orderIds) await sendOrderMessage(id, event, opts);
  });
}

export async function addHistory(orderId: number, status: OrderStatus, by: string, note?: string | null) {
  await prisma.orderStatusHistory.create({ data: { orderId, status, by: by.slice(0, 100), note: note?.slice(0, 300) || null } });
}

export type StatusChange = { changed: string[]; skipped: { order: string; reason: "same" | "cancelled" }[] };

/**
 * The one place an order's status changes. It writes the timeline, gives stock back when an
 * order is cancelled, and sends that step's SMS. A cancelled order cannot be opened again
 * (its stock is already back on the shelf), the customer can order again instead.
 */
export async function changeOrderStatus(ids: number[], status: OrderStatus, { by, note }: { by: string; note?: string | null }): Promise<StatusChange> {
  const orders = await prisma.order.findMany({
    where: { id: { in: ids } },
    select: {
      id: true,
      orderNumber: true,
      status: true,
      stockReserved: true,
      items: { select: { productId: true, variantId: true, quantity: true, returnItems: { where: { restocked: true }, select: { quantity: true } } } },
    },
  });
  const result: StatusChange = { changed: [], skipped: [] };
  const moved: number[] = [];
  for (const o of orders) {
    if (o.status === status) {
      result.skipped.push({ order: o.orderNumber, reason: "same" });
      continue;
    }
    if (o.status === "CANCELLED") {
      result.skipped.push({ order: o.orderNumber, reason: "cancelled" });
      continue;
    }
    const giveBack = status === "CANCELLED" && o.stockReserved;
    await prisma.$transaction(async (tx) => {
      // Only if nobody changed it meanwhile (two admins, or the courier webhook)
      const done = await tx.order.updateMany({
        where: { id: o.id, status: o.status },
        data: { status, ...(status === "CANCELLED" ? { cancelReason: note?.slice(0, 300) || null, stockReserved: false } : {}) },
      });
      if (!done.count) return;
      // Pieces already put back by a return are not added twice
      if (giveBack) await restoreStock(tx, o.items.map((i) => ({ ...i, quantity: i.quantity - i.returnItems.reduce((n, r) => n + r.quantity, 0) })));
      await tx.orderStatusHistory.create({ data: { orderId: o.id, status, by: by.slice(0, 100), note: note?.slice(0, 300) || null } });
      moved.push(o.id);
      result.changed.push(o.orderNumber);
    });
  }
  queueMessages(moved, STATUS_EVENT[status]);
  return result;
}
