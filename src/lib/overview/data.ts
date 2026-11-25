import "server-only";
import type { OrderStatus } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { DAY_MS, dhakaMidnight, type DateRange } from "./range";

/** Order groups shown on the overview. "running" = not finished yet. */
export const GROUPS = ["total", "delivered", "cancelled", "returned", "running", "deleted"] as const;
export type Group = (typeof GROUPS)[number];
export type Tally = { count: number; amount: number };

const groupOf = (s: OrderStatus): Exclude<Group, "total" | "deleted"> =>
  s === "DELIVERED" ? "delivered" : s === "CANCELLED" ? "cancelled" : s === "RETURNED" ? "returned" : "running";

const empty = (): Record<Group, Tally> => Object.fromEntries(GROUPS.map((g) => [g, { count: 0, amount: 0 }])) as Record<Group, Tally>;

function tallyByStatus(rows: { status: OrderStatus; _count: { _all: number }; _sum: { total: number | null } }[]) {
  const t = empty();
  for (const r of rows) {
    const add = (g: Group) => {
      t[g].count += r._count._all;
      t[g].amount += r._sum.total ?? 0;
    };
    add("total");
    add(groupOf(r.status));
  }
  return t;
}

type DeletedOrder = { orderNumber: string; customerName: string; phone: string; total: number; status: string };
export type DeletedRow = DeletedOrder & { deletedAt: Date; by: string };

/** Deleted orders come from the activity log (deleting removes the order itself). */
async function deletedOrders(range: { from: Date | null; to: Date }, take?: number): Promise<DeletedRow[]> {
  const logs = await prisma.activityLog.findMany({
    where: { action: "order.delete", createdAt: { ...(range.from ? { gte: range.from } : {}), lt: range.to } },
    orderBy: { createdAt: "desc" },
    select: { createdAt: true, adminName: true, details: true },
    take: take ? take * 2 : undefined,
  });
  const rows = logs.flatMap((l) => {
    const orders = (l.details as { orders?: DeletedOrder[] } | null)?.orders;
    return Array.isArray(orders) ? orders.map((o) => ({ ...o, total: Number(o.total) || 0, deletedAt: l.createdAt, by: l.adminName })) : [];
  });
  return take ? rows.slice(0, take) : rows;
}

const rate = (part: number, whole: number) => (whole > 0 ? (part / whole) * 100 : 0);

export function ratesOf(t: Record<Group, Tally>) {
  const resolved = t.delivered.count + t.cancelled.count + t.returned.count;
  return {
    resolved,
    success: rate(t.delivered.count, resolved),
    cancel: rate(t.cancelled.count, resolved),
    return: rate(t.returned.count, resolved),
  };
}

export type ProductRow = {
  name: string;
  image: string | null;
  orders: number;
  qty: number;
  amount: number;
  byGroup: Record<"delivered" | "cancelled" | "returned" | "running", number>;
};

/** Per product (by the name saved on the order): how many pieces and in what state. */
async function productRows(range: DateRange): Promise<ProductRow[]> {
  const items = await prisma.orderItem.findMany({
    where: { order: { createdAt: { ...(range.from ? { gte: range.from } : {}), lt: range.to } } },
    select: { productName: true, imageUrl: true, quantity: true, lineTotal: true, orderId: true, order: { select: { status: true } } },
  });
  const map = new Map<string, ProductRow & { orderIds: Set<number> }>();
  for (const it of items) {
    let row = map.get(it.productName);
    if (!row) {
      row = { name: it.productName, image: it.imageUrl, orders: 0, qty: 0, amount: 0, byGroup: { delivered: 0, cancelled: 0, returned: 0, running: 0 }, orderIds: new Set() };
      map.set(it.productName, row);
    }
    row.orderIds.add(it.orderId);
    row.qty += it.quantity;
    row.amount += it.lineTotal;
    row.byGroup[groupOf(it.order.status)] += it.quantity;
  }
  return [...map.values()]
    .map(({ orderIds, ...r }) => ({ ...r, orders: orderIds.size }))
    .sort((a, b) => b.qty - a.qty)
    .slice(0, 50);
}

/** Orders per day for the 14 days ending with the range, per group (for the small trend lines). */
async function trend(range: DateRange): Promise<Record<Group, number[]>> {
  const end = dhakaMidnight(new Date(range.to.getTime() - 1)).getTime() + DAY_MS;
  const start = end - 14 * DAY_MS;
  const [orders, deleted] = await Promise.all([
    prisma.order.findMany({ where: { createdAt: { gte: new Date(start), lt: new Date(end) } }, select: { createdAt: true, status: true } }),
    deletedOrders({ from: new Date(start), to: new Date(end) }),
  ]);
  const series = Object.fromEntries(GROUPS.map((g) => [g, Array(14).fill(0)])) as Record<Group, number[]>;
  const idx = (d: Date) => Math.min(13, Math.max(0, Math.floor((d.getTime() - start) / DAY_MS)));
  for (const o of orders) {
    series.total[idx(o.createdAt)]++;
    series[groupOf(o.status)][idx(o.createdAt)]++;
  }
  for (const d of deleted) series.deleted[idx(d.deletedAt)]++;
  return series;
}

export async function getOverview(range: DateRange) {
  const when = { createdAt: { ...(range.from ? { gte: range.from } : {}), lt: range.to } };
  const [inRange, allTime, deleted, allDeleted, products, series] = await Promise.all([
    prisma.order.groupBy({ by: ["status"], where: when, _count: { _all: true }, _sum: { total: true } }),
    prisma.order.groupBy({ by: ["status"], _count: { _all: true }, _sum: { total: true } }),
    deletedOrders(range),
    deletedOrders({ from: null, to: new Date(Date.now() + DAY_MS) }),
    productRows(range),
    trend(range),
  ]);

  const tally = tallyByStatus(inRange);
  tally.deleted = { count: deleted.length, amount: deleted.reduce((s, d) => s + d.total, 0) };
  const all = tallyByStatus(allTime);
  all.deleted = { count: allDeleted.length, amount: allDeleted.reduce((s, d) => s + d.total, 0) };

  // The list shows the newest 100; the counts above include all of them
  return { tally, rates: ratesOf(tally), all, deleted: deleted.slice(0, 100), products, series };
}

export type Overview = Awaited<ReturnType<typeof getOverview>>;
