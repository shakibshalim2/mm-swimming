import "server-only";
import { getSteadfastConfig } from "@/lib/integrations";

/**
 * Steadfast Courier merchant API.
 * Keys come from the Steadfast merchant panel and are entered in Admin → Integrations
 * (stored encrypted in the database, see src/lib/integrations.ts).
 */

export type SteadfastOrder = {
  invoice: string;
  recipient_name: string;
  recipient_phone: string;
  recipient_address: string;
  cod_amount: number;
  note?: string;
  item_description?: string;
  recipient_email?: string;
};

export type SteadfastResult =
  | { invoice: string; ok: true; consignmentId: string; trackingCode: string; status: string }
  | { invoice: string; ok: false; error: string };

export const STEADFAST_FINAL_STATUSES = ["delivered", "partial_delivered", "cancelled"];

const BASE_URL = "https://portal.packzy.com/api/v1";

async function request<T>(method: "GET" | "POST", path: string, body?: unknown): Promise<T> {
  const config = await getSteadfastConfig();
  if (!config) throw new Error("Steadfast API key সেট করা নেই (Admin → Integrations)");
  const res = await fetch(`${BASE_URL}${path}`, {
    method,
    headers: {
      "Api-Key": config.apiKey,
      "Secret-Key": config.secretKey,
      "Content-Type": "application/json",
      Accept: "application/json",
    },
    body: body === undefined ? undefined : JSON.stringify(body),
    cache: "no-store",
    signal: AbortSignal.timeout(30_000),
  });
  const text = await res.text();
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    throw new Error(`Steadfast returned HTTP ${res.status} (not JSON)`);
  }
  if (!res.ok) {
    const message = (json as { message?: string })?.message;
    throw new Error(message ? `Steadfast: ${message}` : `Steadfast returned HTTP ${res.status}`);
  }
  return json as T;
}

function errorText(item: Record<string, unknown>): string {
  for (const key of ["message", "error", "errors"]) {
    const v = item[key];
    if (typeof v === "string" && v) return v;
    if (v && typeof v === "object") return JSON.stringify(v).slice(0, 300);
  }
  return "Rejected by Steadfast";
}

/** Sends one order. Never retried automatically, so a parcel can't be created twice. */
export async function createSteadfastOrder(order: SteadfastOrder): Promise<SteadfastResult> {
  try {
    const res = await request<{
      status: number;
      message?: string;
      consignment?: { consignment_id: number | string; tracking_code: string; status: string };
      errors?: unknown;
    }>("POST", "/create_order", order);
    if (res.status === 200 && res.consignment) {
      return {
        invoice: order.invoice,
        ok: true,
        consignmentId: String(res.consignment.consignment_id),
        trackingCode: res.consignment.tracking_code,
        status: res.consignment.status,
      };
    }
    return { invoice: order.invoice, ok: false, error: errorText(res as Record<string, unknown>) };
  } catch (err) {
    return { invoice: order.invoice, ok: false, error: err instanceof Error ? err.message : "Request failed" };
  }
}

/** Sends up to 500 orders per request. One failed order doesn't fail the others. */
export async function createSteadfastBulk(orders: SteadfastOrder[]): Promise<SteadfastResult[]> {
  const results: SteadfastResult[] = [];
  for (let i = 0; i < orders.length; i += 500) {
    const chunk = orders.slice(i, i + 500);
    try {
      const res = await request<{ status: number; message?: string; data?: Record<string, unknown>[] }>(
        "POST",
        "/create_order/bulk-order",
        chunk,
      );
      const byInvoice = new Map((res.data ?? []).map((d) => [String(d.invoice), d]));
      for (const order of chunk) {
        const item = byInvoice.get(order.invoice);
        if (item && item.status === "success" && item.consignment_id) {
          results.push({
            invoice: order.invoice,
            ok: true,
            consignmentId: String(item.consignment_id),
            trackingCode: String(item.tracking_code ?? ""),
            status: "in_review",
          });
        } else {
          results.push({
            invoice: order.invoice,
            ok: false,
            error: item ? errorText(item) : res.message || "No result returned for this order",
          });
        }
      }
    } catch (err) {
      const error = err instanceof Error ? err.message : "Request failed";
      for (const order of chunk) results.push({ invoice: order.invoice, ok: false, error });
    }
  }
  return results;
}

export async function getSteadfastStatus(consignmentId: string): Promise<string> {
  const res = await request<{ status: number; delivery_status?: string; message?: string }>(
    "GET",
    `/status_by_cid/${encodeURIComponent(consignmentId)}`,
  );
  if (!res.delivery_status) throw new Error(res.message || "No delivery status returned");
  return res.delivery_status;
}

export async function getSteadfastBalance(): Promise<number> {
  const res = await request<{ status: number; current_balance?: number }>("GET", "/get_balance");
  return Number(res.current_balance ?? 0);
}

export function steadfastTrackingUrl(trackingCode: string): string {
  return `https://steadfast.com.bd/t/${encodeURIComponent(trackingCode)}`;
}

/** Steadfast delivery status -> our order status (null = no change) */
export function mapSteadfastStatus(status: string): "DELIVERED" | "RETURNED" | null {
  if (status === "delivered" || status === "partial_delivered") return "DELIVERED";
  if (status === "cancelled") return "RETURNED";
  return null;
}

/** Low-level GET/POST for other Steadfast features (payments). */
export const steadfastRequest = request;
