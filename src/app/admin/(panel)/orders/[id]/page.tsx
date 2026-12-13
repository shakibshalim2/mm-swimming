import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { CourierCard } from "@/components/admin/order/courier-card";
import { CustomerCard } from "@/components/admin/order/customer-card";
import { ItemsCard } from "@/components/admin/order/items-card";
import { OrderEditor, type PaymentStatusValue } from "@/components/admin/order/order-editor";
import { OrderMessages } from "@/components/admin/order/order-messages";
import { OrderTimeline } from "@/components/admin/order/order-timeline";
import { ReturnPanel } from "@/components/admin/order/return-panel";
import { PageHeader, StatusBadge } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime, isPast } from "@/lib/format";
import { steadfastReady } from "@/lib/integrations";
import { orderMessagePreviews } from "@/lib/order-messages/send";
import { hasPermission } from "@/lib/permissions";
import { getSmsSettings, smsReady } from "@/lib/sms";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Order" };

const day = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });
const short = (name: string) => name.split("|")[0].trim();

export default async function OrderDetailPage(props: PageProps<"/admin/orders/[id]">) {
  const [admin, lang] = await Promise.all([requirePermissionPage("orders"), getAdminLang()]);
  const t = makeT(lang);
  const { id } = await props.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();

  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: { include: { returnItems: { select: { quantity: true } } } },
      history: { orderBy: { id: "desc" } },
      returns: { orderBy: { id: "desc" }, include: { items: { include: { orderItem: { select: { productName: true } } } } } },
    },
  });
  if (!order) notFound();

  // This customer's other orders: helps spot repeat buyers and fake orders
  const [counts, previous, logs, previews, sms, sfReady] = await Promise.all([
    prisma.order.groupBy({ by: ["status"], where: { phone: order.phone, id: { not: order.id } }, _count: true }),
    prisma.order.findMany({
      where: { phone: order.phone, id: { not: order.id } },
      orderBy: { createdAt: "desc" },
      take: 5,
      select: { id: true, orderNumber: true, status: true, total: true, createdAt: true },
    }),
    prisma.smsLog.findMany({ where: { orderId: order.id }, orderBy: { id: "desc" }, take: 50, select: { id: true, kind: true, ok: true, error: true, createdAt: true } }),
    orderMessagePreviews(order.id),
    getSmsSettings(),
    steadfastReady(),
  ]);
  const count = (s?: string) => counts.filter((h) => !s || h.status === s).reduce((n, h) => n + h._count, 0);
  const returnedOf = (i: (typeof order.items)[number]) => i.returnItems.reduce((n, r) => n + r.quantity, 0);

  return (
    <>
      <Link href="/admin/orders" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ocean hover:underline">
        <ArrowLeft className="size-4" /> {t("Orders", "অর্ডার")}
      </Link>
      <PageHeader
        title={t(`Order ${order.orderNumber}`, `অর্ডার ${order.orderNumber}`)}
        description={t(`Placed ${formatDateTime(order.createdAt)}`, `অর্ডার এসেছে ${formatDateTime(order.createdAt)}`)}
        actions={
          <>
            <StatusBadge status={order.status} />
            <a
              href={`/admin/orders/print?ids=${order.id}`}
              target="_blank"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium hover:bg-muted"
            >
              <Printer className="size-4" /> {t("Print invoice", "ইনভয়েস প্রিন্ট")}
            </a>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="min-w-0 space-y-6">
          <ItemsCard t={t} order={{ ...order, items: order.items.map((i) => ({ ...i, returned: returnedOf(i) })) }} />
          <OrderEditor
            steadfastReady={sfReady}
            canDelete={hasPermission(admin, "delete")}
            subtotal={order.subtotal}
            order={{
              id: order.id,
              customerName: order.customerName,
              phone: order.phone,
              email: order.email ?? "",
              cityName: order.cityName,
              zoneName: order.zoneName,
              areaName: order.areaName ?? "",
              address: order.address,
              note: order.note ?? "",
              adminNote: order.adminNote ?? "",
              status: order.status,
              deliveryFee: order.deliveryFee,
              discount: order.discount,
              courier: order.courier ?? "",
              trackingCode: order.trackingCode ?? "",
              consignmentId: order.consignmentId ?? "",
              paymentStatus: (["UNPAID", "PARTIAL", "PAID"].includes(order.paymentStatus) ? order.paymentStatus : "UNPAID") as PaymentStatusValue,
              paidAmount: order.paidAmount,
              paymentRef: order.paymentRef ?? "",
              cancelReason: order.cancelReason ?? "",
            }}
          />
          <ReturnPanel
            orderId={order.id}
            canRecord={["SHIPPED", "DELIVERED", "RETURNED"].includes(order.status)}
            lines={order.items.map((i) => ({ id: i.id, name: short(i.productName) + (i.variantName ? ` (${i.variantName})` : ""), ordered: i.quantity, returned: returnedOf(i) }))}
            records={order.returns.map((r) => ({
              id: r.id,
              reference: r.reference,
              reason: r.reason,
              note: r.note,
              refundAmount: r.refundAmount,
              refundStatus: r.refundStatus,
              refundDue: r.refundDueAt ? day.format(r.refundDueAt) : null,
              overdue: r.refundStatus === "DUE" && isPast(r.refundDueAt),
              refundedAt: r.refundedAt ? formatDateTime(r.refundedAt) : null,
              refundMethod: [r.refundMethod, r.refundRef].filter(Boolean).join(" · ") || null,
              createdAt: formatDateTime(r.createdAt),
              createdBy: r.createdBy,
              items: r.items.map((i) => ({ name: short(i.orderItem.productName), quantity: i.quantity, restocked: i.restocked })),
            }))}
          />
        </div>

        <div className="min-w-0 space-y-6">
          <CustomerCard t={t} order={order} previous={previous} counts={{ all: count(), delivered: count("DELIVERED"), failed: count("RETURNED") + count("CANCELLED") }} />
          <CourierCard t={t} order={order} />
          <OrderMessages
            orderId={order.id}
            phone={order.phone}
            smsReady={smsReady(sms)}
            previews={previews}
            logs={logs.map((l) => ({ id: l.id, kind: l.kind, ok: l.ok, error: l.error, at: formatDateTime(l.createdAt) }))}
          />
          <OrderTimeline t={t} steps={order.history} />
        </div>
      </div>
    </>
  );
}
