import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { toEnglishDigits } from "@/lib/format";
import { riskOf, type History, type Risk } from "@/lib/risk";

export type CustomerRow = History & {
  phone: string;
  name: string;
  location: string;
  spent: number;
  lastOrder: Date | null;
  risk: Risk;
};

function searchWhere(q?: string): Prisma.OrderWhereInput {
  if (!q) return {};
  const digits = toEnglishDigits(q).replace(/[^0-9]/g, "");
  return { OR: [...(digits ? [{ phone: { contains: digits } }] : []), { customerName: { contains: q, mode: "insensitive" } }] };
}

/** Order history per phone number (all customers, or only these phones). */
export async function historiesByPhone(phones?: string[]): Promise<Map<string, History & { spent: number; last: Date | null }>> {
  const rows = await prisma.order.groupBy({
    by: ["phone", "status"],
    where: phones ? { phone: { in: phones } } : {},
    _count: { _all: true },
    _sum: { total: true },
    _max: { createdAt: true },
  });
  const map = new Map<string, History & { spent: number; last: Date | null }>();
  for (const r of rows) {
    const h = map.get(r.phone) ?? { orders: 0, delivered: 0, cancelled: 0, returned: 0, spent: 0, last: null };
    h.orders += r._count._all;
    if (r.status === "DELIVERED") {
      h.delivered += r._count._all;
      h.spent += r._sum.total ?? 0;
    } else if (r.status === "CANCELLED") h.cancelled += r._count._all;
    else if (r.status === "RETURNED") h.returned += r._count._all;
    const last = r._max.createdAt;
    if (last && (!h.last || last > h.last)) h.last = last;
    map.set(r.phone, h);
  }
  return map;
}

/** Risk for a set of phones (used by the orders list). */
export async function riskByPhone(phones: string[]): Promise<Map<string, Risk>> {
  const h = await historiesByPhone([...new Set(phones)]);
  return new Map([...h].map(([p, x]) => [p, riskOf(x)]));
}

/** Every customer matching the search, with history and risk. */
export async function listCustomers(q?: string): Promise<CustomerRow[]> {
  const where = searchWhere(q);
  const phones = q ? (await prisma.order.groupBy({ by: ["phone"], where })).map((g) => g.phone) : undefined;
  const [hist, latest] = await Promise.all([
    historiesByPhone(phones),
    prisma.order.findMany({
      where: phones ? { phone: { in: phones } } : {},
      orderBy: { createdAt: "desc" },
      distinct: ["phone"],
      select: { phone: true, customerName: true, cityName: true, zoneName: true },
    }),
  ]);
  const info = new Map(latest.map((l) => [l.phone, l]));
  return [...hist].map(([phone, h]) => {
    const i = info.get(phone);
    return {
      phone,
      name: i?.customerName ?? "",
      location: i ? `${i.zoneName}, ${i.cityName}` : "",
      orders: h.orders,
      delivered: h.delivered,
      cancelled: h.cancelled,
      returned: h.returned,
      spent: h.spent,
      lastOrder: h.last,
      risk: riskOf(h),
    };
  });
}
