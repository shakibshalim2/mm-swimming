import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, Printer } from "lucide-react";
import { OrderEditor } from "@/components/admin/order-editor";
import { Card, PageHeader, Pill, SOURCE_LABEL, StatusBadge } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime, formatPrice } from "@/lib/format";
import { steadfastReady } from "@/lib/integrations";
import { steadfastTrackingUrl } from "@/lib/steadfast";

export const metadata: Metadata = { title: "Order" };

export default async function OrderDetailPage(props: PageProps<"/admin/orders/[id]">) {
  await requirePermissionPage("orders");
  const { id } = await props.params;
  const orderId = Number(id);
  if (!Number.isInteger(orderId) || orderId <= 0) notFound();

  const order = await prisma.order.findUnique({ where: { id: orderId }, include: { items: true } });
  if (!order) notFound();

  // This customer's other orders: helps spot repeat buyers and fake orders
  const history = await prisma.order.groupBy({
    by: ["status"],
    where: { phone: order.phone, id: { not: order.id } },
    _count: true,
  });
  const historyCount = (s?: string) =>
    history.filter((h) => !s || h.status === s).reduce((n, h) => n + h._count, 0);
  const previous = historyCount();
  const delivered = historyCount("DELIVERED");
  const failed = historyCount("RETURNED") + historyCount("CANCELLED");

  return (
    <>
      <Link href="/admin/orders" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ocean hover:underline">
        <ArrowLeft className="size-4" /> Orders
      </Link>
      <PageHeader
        title={`Order ${order.orderNumber}`}
        description={`Placed ${formatDateTime(order.createdAt)}`}
        actions={
          <>
            <StatusBadge status={order.status} />
            <a
              href={`/admin/orders/print?ids=${order.id}`}
              target="_blank"
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium hover:bg-muted"
            >
              <Printer className="size-4" /> Print invoice
            </a>
          </>
        }
      />

      <div className="grid gap-6 xl:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Card className="overflow-hidden">
            <h2 className="border-b p-4 font-bold text-ocean-deep">Items</h2>
            <ul className="divide-y">
              {order.items.map((item) => (
                <li key={item.id} className="flex items-center gap-3 p-4">
                  <span className="relative size-14 shrink-0 overflow-hidden rounded-md border bg-white">
                    {item.imageUrl && <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-contain p-0.5" />}
                  </span>
                  <span className="min-w-0 flex-1 text-sm">
                    {item.productId ? (
                      <Link href={`/admin/products/${item.productId}`} className="line-clamp-2 font-semibold hover:text-ocean">{item.productName}</Link>
                    ) : (
                      <span className="line-clamp-2 font-semibold">{item.productName}</span>
                    )}
                    <span className="text-xs text-muted-foreground">
                      {item.variantName ? `${item.variantName} · ` : ""}{item.quantity} × {formatPrice(item.unitPrice)}
                    </span>
                  </span>
                  <span className="font-bold">{formatPrice(item.lineTotal)}</span>
                </li>
              ))}
            </ul>
            <dl className="space-y-1.5 border-t bg-muted/30 p-4 text-sm">
              <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
              {order.discount > 0 && (
                <div className="flex justify-between text-emerald-700">
                  <dt>Discount{order.couponCode ? ` (কুপন ${order.couponCode})` : ""}</dt>
                  <dd>−{formatPrice(order.discount)}</dd>
                </div>
              )}
              <div className="flex justify-between"><dt>Delivery</dt><dd>{formatPrice(order.deliveryFee)}</dd></div>
              <div className="flex justify-between text-base font-extrabold">
                <dt>Total ({order.paymentMethod === "BKASH" ? "bKash" : "COD"})</dt>
                <dd>{formatPrice(order.total)}</dd>
              </div>
            </dl>
            {order.paymentMethod === "BKASH" && (
              <div className="border-t bg-[#e2136e]/5 p-4 text-sm">
                <p className="font-semibold">bKash Send Money</p>
                <p className="mt-0.5">
                  পাঠানো নম্বর: <a href={`tel:${order.bkashSender}`} className="font-mono font-semibold hover:underline">{order.bkashSender}</a>
                </p>
                <p>
                  TrxID: <span className="font-mono font-semibold select-all">{order.bkashTrxId}</span>
                </p>
                <p className="mt-1 font-bangla text-xs text-muted-foreground">bKash অ্যাপে TrxID ও টাকার পরিমাণ মিলিয়ে তারপর অর্ডার কনফার্ম করুন।</p>
              </div>
            )}
          </Card>

          <OrderEditor
            steadfastReady={await steadfastReady()}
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
            }}
          />
        </div>

        <div className="space-y-6">
          <Card className="p-4">
            <h2 className="mb-3 font-bold text-ocean-deep">Customer</h2>
            <p className="font-semibold">{order.customerName}</p>
            <p className="text-sm"><a href={`tel:${order.phone}`} className="text-ocean hover:underline">{order.phone}</a></p>
            {order.email && <p className="text-sm text-muted-foreground">{order.email}</p>}
            <p className="mt-3 text-sm">{order.address}</p>
            <p className="text-sm text-muted-foreground">{[order.areaName, order.zoneName, order.cityName].filter(Boolean).join(", ")}</p>
            {order.note && (
              <p className="mt-3 rounded-md bg-amber-50 p-2 text-sm text-amber-900"><span className="font-semibold">Customer note:</span> {order.note}</p>
            )}
            <div className="mt-3 flex flex-wrap items-center gap-1.5 border-t pt-3 text-xs">
              <Pill tone="blue">Source: {SOURCE_LABEL[order.source]}</Pill>
              {previous === 0 ? (
                <Pill>নতুন কাস্টমার</Pill>
              ) : (
                <Link href={`/admin/orders?q=${order.phone}`} className="inline-flex flex-wrap gap-1.5">
                  <Pill>আগের অর্ডার {previous}</Pill>
                  {delivered > 0 && <Pill tone="green">Delivered {delivered}</Pill>}
                  {failed > 0 && <Pill tone="red">Returned/Cancelled {failed}</Pill>}
                </Link>
              )}
            </div>
          </Card>

          <Card className="p-4">
            <h2 className="mb-3 font-bold text-ocean-deep">Courier</h2>
            {order.consignmentId || order.trackingCode ? (
              <dl className="space-y-1 text-sm">
                <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Courier</dt><dd className="font-semibold">{order.courier}</dd></div>
                {order.consignmentId && <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Consignment</dt><dd className="font-mono">{order.consignmentId}</dd></div>}
                {order.trackingCode && (
                  <div className="flex justify-between gap-2">
                    <dt className="text-muted-foreground">Tracking</dt>
                    <dd className="font-mono">
                      {order.courier === "steadfast" ? (
                        <a href={steadfastTrackingUrl(order.trackingCode)} target="_blank" rel="noopener noreferrer" className="text-ocean hover:underline">{order.trackingCode}</a>
                      ) : order.trackingCode}
                    </dd>
                  </div>
                )}
                {order.courierStatus && <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Status</dt><dd className="font-semibold">{order.courierStatus.replaceAll("_", " ")}</dd></div>}
                {order.courierMessage && <p className="rounded-md bg-muted p-2 text-xs">{order.courierMessage}</p>}
                {order.courierUpdatedAt && <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Updated</dt><dd>{formatDateTime(order.courierUpdatedAt)}</dd></div>}
                {order.sentToCourierAt && <div className="flex justify-between gap-2"><dt className="text-muted-foreground">Sent</dt><dd>{formatDateTime(order.sentToCourierAt)}</dd></div>}
              </dl>
            ) : (
              <p className="text-sm text-muted-foreground">এখনো কুরিয়ারে পাঠানো হয়নি।</p>
            )}
            {order.courierError && (
              <p className="mt-3 rounded-md bg-destructive/10 p-2 text-xs text-destructive"><span className="font-semibold">Last error:</span> {order.courierError}</p>
            )}
          </Card>
        </div>
      </div>
    </>
  );
}
