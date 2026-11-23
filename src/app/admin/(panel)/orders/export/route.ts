import type { NextRequest } from "next/server";
import { SOURCE_LABEL, STATUS_LABEL } from "@/components/admin/ui";
import { logActivity } from "@/lib/activity";
import { getCurrentAdmin } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { dhakaDateString, orderWhere, parseOrderFilters } from "@/lib/orders";

const MAX_ROWS = 10_000;

/**
 * One CSV cell. Quotes everything, and stops spreadsheet formulas
 * (a cell starting with = + - @ would otherwise run in Excel).
 */
function cell(value: string | number | null | undefined): string {
  let s = value == null ? "" : String(value);
  if (/^[=+\-@\t\r]/.test(s)) s = `'${s}`;
  return `"${s.replace(/"/g, '""')}"`;
}

/** GET /admin/orders/export?ids=1,2,3 or with the same filters as the order list */
export async function GET(request: NextRequest) {
  const admin = await getCurrentAdmin();
  if (!admin) return new Response("Unauthorized", { status: 401 });
  if (!hasPermission(admin, "orders")) return new Response("Forbidden", { status: 403 });

  const sp = Object.fromEntries(request.nextUrl.searchParams);
  const ids = (sp.ids ?? "")
    .split(",")
    .map((v) => Number(v))
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, MAX_ROWS);

  const orders = await prisma.order.findMany({
    where: ids.length ? { id: { in: ids } } : orderWhere(parseOrderFilters(sp)),
    orderBy: { createdAt: "desc" },
    take: MAX_ROWS,
    include: { items: { select: { productName: true, variantName: true, quantity: true } } },
  });

  const header = [
    "Order No",
    "Date",
    "Status",
    "Source",
    "Customer",
    "Phone",
    "Email",
    "City",
    "Zone",
    "Area",
    "Address",
    "Items",
    "Subtotal",
    "Discount",
    "Delivery",
    "Total (COD)",
    "Courier",
    "Consignment ID",
    "Tracking Code",
    "Courier Status",
    "Customer Note",
    "Admin Note",
  ];
  const rows = orders.map((o) =>
    [
      o.orderNumber,
      formatDateTime(o.createdAt),
      STATUS_LABEL[o.status],
      SOURCE_LABEL[o.source],
      o.customerName,
      o.phone,
      o.email,
      o.cityName,
      o.zoneName,
      o.areaName,
      o.address,
      o.items
        .map((i) => `${i.productName.split("|")[0].trim()}${i.variantName ? ` (${i.variantName})` : ""} x${i.quantity}`)
        .join("; "),
      o.subtotal,
      o.discount,
      o.deliveryFee,
      o.total,
      o.courier,
      o.consignmentId,
      o.trackingCode,
      o.courierStatus,
      o.note,
      o.adminNote,
    ]
      .map(cell)
      .join(","),
  );

  // Exports contain customer phone numbers and addresses, so they are recorded
  await logActivity(admin, {
    action: "order.export",
    section: "orders",
    summary: `${orders.length} টি অর্ডার CSV ডাউনলোড করেছেন`,
    details: ids.length ? { ids: ids.length } : { filters: Object.fromEntries(Object.entries(sp).filter(([k]) => k !== "page")) },
  });

  // BOM so Excel reads Bangla text as UTF-8
  const csv = String.fromCharCode(0xfeff) + [header.map(cell).join(","), ...rows].join("\r\n");
  return new Response(csv, {
    headers: {
      "Content-Type": "text/csv; charset=utf-8",
      "Content-Disposition": `attachment; filename="orders-${dhakaDateString(new Date())}.csv"`,
      "Cache-Control": "no-store",
    },
  });
}
