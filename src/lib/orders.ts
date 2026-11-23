import "server-only";
import { randomBytes, randomInt } from "node:crypto";
import type { Prisma } from "@/generated/prisma/client";
import type { OrderSource, OrderStatus } from "@/generated/prisma/enums";
import { toEnglishDigits } from "@/lib/format";

export const ORDER_STATUS_VALUES: OrderStatus[] = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "RETURNED",
  "CANCELLED",
];

export const ORDER_SOURCE_VALUES: OrderSource[] = ["WEBSITE", "PHONE", "WHATSAPP", "FACEBOOK", "OTHER"];

/** e.g. MM261123-4821 (date in Bangladesh time + 4 random digits) */
export function newOrderNumber(): string {
  return `MM${dhakaDateString(new Date()).slice(2).replaceAll("-", "")}-${randomInt(1000, 10000)}`;
}

/** Random, unguessable token for the customer's order link */
export function newPublicToken(): string {
  return randomBytes(16).toString("hex");
}

const DHAKA_OFFSET_MS = 6 * 3600_000;

/** YYYY-MM-DD of a moment, in Bangladesh time */
export function dhakaDateString(d: Date): string {
  return new Date(d.getTime() + DHAKA_OFFSET_MS).toISOString().slice(0, 10);
}

/** Start of a Bangladesh calendar day (YYYY-MM-DD) as a UTC moment; null for invalid input */
export function dhakaDayStart(ymd: string): Date | null {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(ymd)) return null;
  const d = new Date(`${ymd}T00:00:00.000Z`);
  if (Number.isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== ymd) return null;
  return new Date(d.getTime() - DHAKA_OFFSET_MS);
}

/** YYYY-MM-DD for today minus n days, in Bangladesh time */
export function dhakaDaysAgo(n: number): string {
  return dhakaDateString(new Date(Date.now() - n * 86400_000));
}

export type OrderFilters = {
  status?: OrderStatus;
  source?: OrderSource;
  q?: string;
  courier?: "sent" | "not-sent";
  from?: string;
  to?: string;
};

type Params = Record<string, string | string[] | undefined>;

function one(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
}

/** Reads order filters from the URL, ignoring anything invalid. */
export function parseOrderFilters(sp: Params): OrderFilters {
  const status = one(sp.status);
  const source = one(sp.source);
  const courier = one(sp.courier);
  let from = one(sp.from);
  let to = one(sp.to);
  if (from && !dhakaDayStart(from)) from = undefined;
  if (to && !dhakaDayStart(to)) to = undefined;
  // Dates picked the wrong way round
  if (from && to && from > to) [from, to] = [to, from];
  return {
    status: ORDER_STATUS_VALUES.includes(status as OrderStatus) ? (status as OrderStatus) : undefined,
    source: ORDER_SOURCE_VALUES.includes(source as OrderSource) ? (source as OrderSource) : undefined,
    q: one(sp.q)?.slice(0, 100),
    courier: courier === "sent" || courier === "not-sent" ? courier : undefined,
    from,
    to,
  };
}

/** Prisma filter for the order list and the CSV export. `status` can be left out (for status counts). */
export function orderWhere(f: OrderFilters, { withStatus = true } = {}): Prisma.OrderWhereInput {
  const createdAt: Prisma.DateTimeFilter = {};
  if (f.from) createdAt.gte = dhakaDayStart(f.from)!;
  if (f.to) createdAt.lt = new Date(dhakaDayStart(f.to)!.getTime() + 86400_000);
  const digits = f.q ? toEnglishDigits(f.q).replace(/[^0-9]/g, "") : "";

  return {
    ...(withStatus && f.status ? { status: f.status } : {}),
    ...(f.source ? { source: f.source } : {}),
    ...(f.courier === "sent" ? { consignmentId: { not: null } } : {}),
    ...(f.courier === "not-sent" ? { consignmentId: null } : {}),
    ...(f.from || f.to ? { createdAt } : {}),
    ...(f.q
      ? {
          OR: [
            { orderNumber: { contains: f.q, mode: "insensitive" } },
            ...(digits ? [{ phone: { contains: digits } }] : []),
            { customerName: { contains: f.q, mode: "insensitive" } },
            { trackingCode: { contains: f.q, mode: "insensitive" } },
          ],
        }
      : {}),
  };
}

/** Query string for a set of filters (used for links and the export button). */
export function orderFilterQuery(f: OrderFilters & { page?: number }): string {
  const params = new URLSearchParams();
  for (const [k, v] of Object.entries(f)) if (v !== undefined && v !== "" && !(k === "page" && v === 1)) params.set(k, String(v));
  return params.toString();
}
