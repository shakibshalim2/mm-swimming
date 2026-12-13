import "server-only";
import type { OrderStatus } from "@/generated/prisma/client";
import { adSpendByDay } from "@/lib/ad-spend";
import { prisma } from "@/lib/db";
import { dhakaDateInput, type DateRange } from "@/lib/overview/range";

/**
 * Profit & Loss rules (all in taka):
 * - Income counts only Delivered orders: order total (products + delivery charge the customer paid).
 * - Product cost = quantity × cost price (saved on the order item, else the variant's, else the product's).
 * - Courier cost: delivered = delivery charge + COD fee %; returned = delivery charge (courier charges the trip); cancelled = 0.
 * - Gateway fee = gateway % of delivered income (0 for cash on delivery).
 * - Ad cost = Ad Spends entries for those days; each order carries its day's ad cost ÷ that day's orders.
 * - Running orders (not finished) are shown but not counted until they are delivered/cancelled/returned.
 */
const RUNNING: OrderStatus[] = ["PENDING", "CONFIRMED", "PROCESSING", "SHIPPED"];

export type PnlOrder = {
  id: number;
  orderNumber: string;
  createdAt: Date;
  customerName: string;
  phone: string;
  status: OrderStatus;
  income: number;
  pending: number;
  cost: number | null;
  costMissing: boolean;
  courier: number | null;
  adShare: number;
  profit: number | null;
};

export async function getProfitAndLoss(range: DateRange) {
  const s = await prisma.siteSetting.findUnique({ where: { id: 1 }, select: { codFeePercent: true, gatewayFeePercent: true } });
  const codPct = s?.codFeePercent ?? 1;
  const gatewayPct = s?.gatewayFeePercent ?? 0;

  const orders = await prisma.order.findMany({
    where: { createdAt: { ...(range.from ? { gte: range.from } : {}), lt: range.to } },
    orderBy: { createdAt: "desc" },
    select: {
      id: true,
      orderNumber: true,
      createdAt: true,
      customerName: true,
      phone: true,
      status: true,
      total: true,
      deliveryFee: true,
      // Money paid (or owed) back, and pieces that went back into stock
      returns: { select: { refundAmount: true, refundStatus: true, items: { select: { orderItemId: true, quantity: true, restocked: true } } } },
      items: {
        select: {
          id: true,
          productName: true,
          quantity: true,
          unitCost: true,
          variant: { select: { costPrice: true } },
          product: { select: { id: true, costPrice: true } },
        },
      },
    },
  });

  const ads = await adSpendByDay(range.from ? range.fromInput : null, range.toInput);
  const perDay = new Map<string, number>();
  for (const o of orders) {
    const d = dhakaDateInput(o.createdAt);
    perDay.set(d, (perDay.get(d) ?? 0) + 1);
  }
  const adTotal = [...ads.values()].reduce((a, b) => a + b, 0);

  const missing = new Map<string, { name: string; productId: number | null; orders: number }>();
  const t = { income: 0, sales: 0, delivery: 0, cost: 0, courier: 0, codFee: 0, returnFee: 0, gateway: 0, delivered: 0, running: 0, runningValue: 0, failed: 0 };

  const rows: PnlOrder[] = orders.map((o) => {
    const day = dhakaDateInput(o.createdAt);
    const adShare = (ads.get(day) ?? 0) / (perDay.get(day) ?? 1);
    let cost = 0;
    let costMissing = false;
    const back = (id: number) => o.returns.flatMap((r) => r.items).filter((ri) => ri.orderItemId === id && ri.restocked).reduce((n, ri) => n + ri.quantity, 0);
    const refund = o.returns.filter((r) => r.refundStatus !== "NONE").reduce((n, r) => n + r.refundAmount, 0);
    for (const it of o.items) {
      const unit = it.unitCost ?? it.variant?.costPrice ?? it.product?.costPrice ?? null;
      if (unit !== null) cost -= unit * back(it.id);
      if (unit === null) {
        costMissing = true;
        const m = missing.get(it.productName) ?? { name: it.productName, productId: it.product?.id ?? null, orders: 0 };
        m.orders++;
        missing.set(it.productName, m);
      } else cost += unit * it.quantity;
    }

    if (o.status === "DELIVERED") {
      const cod = Math.round((o.total * codPct) / 100);
      const gw = Math.round((o.total * gatewayPct) / 100);
      const income = o.total - refund;
      t.income += income;
      t.delivery += o.deliveryFee;
      t.sales += income - o.deliveryFee;
      t.cost += cost;
      t.courier += o.deliveryFee + cod;
      t.codFee += cod;
      t.gateway += gw;
      t.delivered++;
      return { ...base(o), income, pending: 0, cost, costMissing, courier: o.deliveryFee + cod, adShare, profit: income - cost - o.deliveryFee - cod - gw - adShare };
    }
    if (o.status === "RETURNED") {
      t.courier += o.deliveryFee;
      t.returnFee += o.deliveryFee;
      t.failed++;
      return { ...base(o), income: 0, pending: 0, cost: null, costMissing, courier: o.deliveryFee, adShare, profit: -o.deliveryFee - adShare };
    }
    if (o.status === "CANCELLED") {
      t.failed++;
      return { ...base(o), income: 0, pending: 0, cost: null, costMissing, courier: null, adShare, profit: -adShare };
    }
    t.running++;
    t.runningValue += o.total;
    return { ...base(o), income: 0, pending: o.total, cost: costMissing ? null : cost, costMissing, courier: null, adShare, profit: null };
  });

  const spend = t.cost + t.courier + t.gateway + adTotal;
  return {
    settings: { codPct, gatewayPct },
    totals: { ...t, ads: adTotal, spend, net: t.income - spend, orders: orders.length },
    missing: [...missing.values()].sort((a, b) => b.orders - a.orders),
    rows: rows.slice(0, 150),
    rowCount: rows.length,
  };
}

function base(o: { id: number; orderNumber: string; createdAt: Date; customerName: string; phone: string; status: OrderStatus }) {
  return { id: o.id, orderNumber: o.orderNumber, createdAt: o.createdAt, customerName: o.customerName, phone: o.phone, status: o.status };
}

export const isRunning = (s: OrderStatus) => RUNNING.includes(s);
export type Pnl = Awaited<ReturnType<typeof getProfitAndLoss>>;
