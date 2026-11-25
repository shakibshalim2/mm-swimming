import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { getSteadfastBalance, steadfastRequest } from "@/lib/steadfast";

/**
 * Steadfast payouts (money Steadfast sent to the shop).
 * Endpoints: GET /payments?page=N (10 per page) and GET /payments/{id}.
 * Steadfast doesn't publish the exact response shape, so everything is read defensively.
 */
export const PAYMENTS_TAG = "steadfast-payments";

export type Payout = {
  id: string;
  amount: number;
  charges: number;
  total: number;
  paidBills: number;
  dueBills: number;
  method: string;
  status: string;
  date: string | null;
};

const num = (v: unknown) => (typeof v === "number" ? v : Number(String(v ?? "").replace(/,/g, "")) || 0);
const str = (v: unknown) => (v === null || v === undefined ? "" : String(v));

/** Finds the list in a bare array, { payments }, { data }, or a paginator { data: { data } }. */
function listFrom(json: unknown): Record<string, unknown>[] {
  if (Array.isArray(json)) return json;
  const o = (json ?? {}) as Record<string, unknown>;
  for (const k of ["payments", "data"]) {
    const v = o[k];
    if (Array.isArray(v)) return v as Record<string, unknown>[];
    if (v && typeof v === "object" && Array.isArray((v as Record<string, unknown>).data)) return (v as { data: Record<string, unknown>[] }).data;
  }
  return [];
}

function toPayout(p: Record<string, unknown>): Payout {
  const id = str(p.payment_id ?? p.id);
  return {
    id: id && !id.startsWith("SFC-") && /^\d+$/.test(id) ? `SFC-${id}` : id,
    amount: num(p.amount),
    charges: num(p.charges),
    total: num(p.total),
    paidBills: num(p.paid_bills),
    dueBills: num(p.due_bills),
    method: str(p.method) || "—",
    status: str(p.status_label ?? p.status) || "—",
    date: str(p.paid_at ?? p.ready_at ?? p.created_at) || null,
  };
}

/** Up to 20 pages (200 payouts), newest first. Cached for an hour; "refresh" clears it. */
export async function getPayouts(): Promise<{ payouts: Payout[]; balance: number | null; fetchedAt: string }> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 3600, expire: 86400 });
  cacheTag(PAYMENTS_TAG);
  const payouts: Payout[] = [];
  for (let page = 1; page <= 20; page++) {
    const json = await steadfastRequest<unknown>("GET", page === 1 ? "/payments" : `/payments?page=${page}`);
    const list = listFrom(json).map(toPayout);
    payouts.push(...list.filter((p) => !payouts.some((x) => x.id === p.id)));
    if (list.length < 10) break;
  }
  const balance = await getSteadfastBalance().catch(() => null);
  return { payouts, balance, fetchedAt: new Date().toISOString() };
}

export type PayoutParcel = { invoice: string; consignmentId: string; cod: number | null; charge: number | null; status: string };

/** Parcels settled in one payout (shape unverified, so any array of parcel-like objects is accepted). */
export async function getPayoutParcels(paymentId: string): Promise<{ raw: Record<string, unknown>; parcels: PayoutParcel[] }> {
  "use cache";
  cacheLife({ stale: 3600, revalidate: 3600, expire: 86400 });
  cacheTag(PAYMENTS_TAG);
  const id = paymentId.replace(/^SFC-/i, "");
  if (!/^\d{1,20}$/.test(id)) throw new Error("Payment ID সঠিক নয়");
  const json = (await steadfastRequest<Record<string, unknown>>("GET", `/payments/${id}`)) ?? {};

  const found: Record<string, unknown>[] = [];
  const walk = (v: unknown, depth: number) => {
    if (depth > 4 || !v || typeof v !== "object") return;
    if (Array.isArray(v)) {
      const items = v.filter((x) => x && typeof x === "object" && ("invoice" in x || "consignment_id" in x)) as Record<string, unknown>[];
      if (items.length) found.push(...items);
      else v.forEach((x) => walk(x, depth + 1));
      return;
    }
    Object.values(v).forEach((x) => walk(x, depth + 1));
  };
  walk(json, 0);

  return {
    raw: json,
    parcels: found.map((p) => ({
      invoice: str(p.invoice),
      consignmentId: str(p.consignment_id ?? p.cid),
      cod: p.cod_amount ?? p.collected_amount ?? p.amount ? num(p.cod_amount ?? p.collected_amount ?? p.amount) : null,
      charge: p.delivery_charge ?? p.charge ? num(p.delivery_charge ?? p.charge) : null,
      status: str(p.status ?? p.delivery_status),
    })),
  };
}
