import { timingSafeEqual } from "node:crypto";
import { after } from "next/server";
import { z } from "zod";
import { logActivity, SYSTEM_STEADFAST } from "@/lib/activity";
import { prisma } from "@/lib/db";
import { getSteadfastWebhookToken } from "@/lib/integrations";
import { clientIp, rateLimit } from "@/lib/rate-limit";
import { sendDeliveredSms } from "@/lib/sms";
import { mapSteadfastStatus } from "@/lib/steadfast";

/**
 * Steadfast calls this URL when a parcel's status changes.
 * Set in the Steadfast portal: Callback URL = https://<your-domain>/api/steadfast/webhook
 * and Auth token = the token from Admin → Integrations (sent as "Authorization: Bearer <token>").
 */

const payloadSchema = z.object({
  notification_type: z.string().max(50).optional(),
  consignment_id: z.union([z.number(), z.string()]).transform(String),
  invoice: z.string().max(100).optional(),
  status: z.string().max(50).optional(),
  tracking_message: z.string().max(1000).optional(),
  updated_at: z.string().max(50).optional(),
});

function tokenMatches(header: string | null, expected: string): boolean {
  const received = header?.match(/^Bearer\s+(.+)$/i)?.[1]?.trim() ?? "";
  const a = Buffer.from(received);
  const b = Buffer.from(expected);
  return a.length === b.length && timingSafeEqual(a, b);
}

const reply = (status: "success" | "error", message: string, code = 200) =>
  Response.json({ status, message }, { status: code });

export async function POST(request: Request) {
  if (!rateLimit(`sf-webhook:${await clientIp()}`, 300, 60_000)) return reply("error", "Too many requests", 429);
  const expected = await getSteadfastWebhookToken();
  if (!expected) return reply("error", "Webhook not configured", 503);
  if (!tokenMatches(request.headers.get("authorization"), expected)) return reply("error", "Unauthorized", 401);

  const length = Number(request.headers.get("content-length") ?? 0);
  if (length > 20_000) return reply("error", "Payload too large", 413);

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return reply("error", "Invalid JSON", 400);
  }
  const parsed = payloadSchema.safeParse(body);
  if (!parsed.success) return reply("error", "Invalid payload", 400);
  const p = parsed.data;

  const order = await prisma.order.findFirst({
    where: {
      consignmentId: p.consignment_id,
      // When Steadfast sends the invoice, it must be ours too
      ...(p.invoice ? { orderNumber: p.invoice } : {}),
    },
    select: { id: true, status: true, orderNumber: true },
  });
  // Unknown parcel (e.g. made from the Steadfast panel): acknowledge so Steadfast doesn't retry forever
  if (!order) return reply("success", "Ignored: order not found");

  const courierStatus = p.status?.trim().toLowerCase().replace(/\s+/g, "_");
  const mapped = courierStatus ? mapSteadfastStatus(courierStatus) : null;
  await prisma.order.update({
    where: { id: order.id },
    data: {
      ...(courierStatus ? { courierStatus } : {}),
      ...(p.tracking_message ? { courierMessage: p.tracking_message.slice(0, 500) } : {}),
      courierUpdatedAt: new Date(),
      // A cancelled order stays cancelled; otherwise follow the courier
      ...(mapped && order.status !== "CANCELLED" ? { status: mapped } : {}),
    },
  });

  if (mapped === "DELIVERED" && order.status !== "CANCELLED") {
    after(() => sendDeliveredSms([order.id]).catch((e) => console.error("delivered SMS failed", e)));
  }

  await logActivity(SYSTEM_STEADFAST, {
    action: "order.courier_webhook",
    section: "orders",
    entityId: order.orderNumber,
    summary: `${order.orderNumber}: courier status "${courierStatus ?? "update"}"${mapped && order.status !== "CANCELLED" && mapped !== order.status ? ` → ${mapped}` : ""}`,
    details: { status: p.status ?? null, message: p.tracking_message ?? null },
  });

  return reply("success", "Webhook received");
}
