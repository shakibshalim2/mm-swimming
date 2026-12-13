import type { Metadata } from "next";
import { PrintButton } from "@/components/admin/print-button";
import { site } from "@/config/site";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime, formatPrice } from "@/lib/format";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Print invoices" };

export default async function PrintInvoicesPage(props: PageProps<"/admin/orders/print">) {
  await requirePermissionPage("orders");
  const raw = (await props.searchParams).ids;
  const ids = String(Array.isArray(raw) ? raw[0] : (raw ?? ""))
    .split(",")
    .map(Number)
    .filter((n) => Number.isInteger(n) && n > 0)
    .slice(0, 200);

  const [orders, s] = await Promise.all([
    ids.length ? prisma.order.findMany({ where: { id: { in: ids } }, include: { items: true }, orderBy: { id: "asc" } }) : [],
    prisma.siteSetting.findUnique({ where: { id: 1 }, select: { legalName: true, tradeLicense: true, tinNumber: true, binNumber: true, hotline: true, officeAddress: true, contactEmail: true } }),
  ]);
  const legal = [s?.tradeLicense && `Trade License: ${s.tradeLicense}`, s?.tinNumber && `TIN: ${s.tinNumber}`, s?.binNumber && `BIN: ${s.binNumber}`].filter(Boolean).join(" · ");

  return (
    <div className="print:m-0">
      <div className="mb-4 flex items-center justify-between print:hidden">
        <p className="text-sm text-muted-foreground">{orders.length} invoice{orders.length === 1 ? "" : "s"}</p>
        <PrintButton />
      </div>
      {orders.length === 0 && <p className="text-sm text-muted-foreground">No orders selected.</p>}
      <div className="space-y-6 print:space-y-0">
        {orders.map((o) => (
          <section key={o.id} className="break-after-page rounded-lg border bg-white p-6 text-sm text-black print:rounded-none print:border-0 print:p-0">
            <header className="flex items-start justify-between border-b pb-4">
              <div>
                <p className="text-xl font-extrabold">{s?.legalName || site.name}</p>
                {s?.officeAddress && <p>{s.officeAddress}</p>}
                <p>
                  {s?.hotline || site.phone} · WhatsApp {site.phone}
                  {s?.contactEmail ? ` · ${s.contactEmail}` : ""}
                </p>
                {legal && <p className="text-xs">{legal}</p>}
              </div>
              <div className="text-right">
                <p className="text-lg font-bold">INVOICE</p>
                <p className="font-semibold">{o.orderNumber}</p>
                <p>{formatDateTime(o.createdAt)}</p>
              </div>
            </header>
            <div className="grid grid-cols-2 gap-4 py-4">
              <div>
                <p className="text-xs font-bold uppercase">Deliver to</p>
                <p className="font-semibold">{o.customerName}</p>
                <p>{o.phone}</p>
                <p>{o.address}</p>
                <p>{[o.areaName, o.zoneName, o.cityName].filter(Boolean).join(", ")}</p>
              </div>
              <div className="text-right">
                <p className="text-xs font-bold uppercase">Payment</p>
                <p className="font-semibold">{o.paymentMethod === "BKASH" ? "bKash" : "Cash on Delivery"}</p>
                <p>{o.paymentStatus === "PAID" ? "Paid in full" : o.paymentStatus === "PARTIAL" ? `Advance paid ${formatPrice(o.paidAmount)}` : "Unpaid"}</p>
                {o.paymentRef && <p>Ref: {o.paymentRef}</p>}
                {o.trackingCode && <p>Tracking: {o.trackingCode}</p>}
                {o.courier && <p>Courier: {o.courier}</p>}
              </div>
            </div>
            <table className="w-full border-collapse">
              <thead>
                <tr className="border-y text-left">
                  <th className="py-2">Item</th>
                  <th className="py-2 text-right">Qty</th>
                  <th className="py-2 text-right">Price</th>
                  <th className="py-2 text-right">Total</th>
                </tr>
              </thead>
              <tbody>
                {o.items.map((i) => (
                  <tr key={i.id} className="border-b">
                    <td className="py-2 pr-2">{i.productName}{i.variantName ? ` (${i.variantName})` : ""}</td>
                    <td className="py-2 text-right">{i.quantity}</td>
                    <td className="py-2 text-right">{formatPrice(i.unitPrice)}</td>
                    <td className="py-2 text-right">{formatPrice(i.lineTotal)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            <div className="mt-3 ml-auto w-60 space-y-1">
              <div className="flex justify-between"><span>Subtotal</span><span>{formatPrice(o.subtotal)}</span></div>
              {o.discount > 0 && <div className="flex justify-between"><span>Discount</span><span>−{formatPrice(o.discount)}</span></div>}
              <div className="flex justify-between"><span>Delivery</span><span>{formatPrice(o.deliveryFee)}</span></div>
              <div className="flex justify-between border-t pt-1 font-semibold"><span>Total</span><span>{formatPrice(o.total)}</span></div>
              {o.paidAmount > 0 && <div className="flex justify-between"><span>Paid</span><span>−{formatPrice(o.paidAmount)}</span></div>}
              <div className="flex justify-between border-t pt-1 text-base font-bold"><span>Collect (COD)</span><span>{formatPrice(Math.max(0, o.total - o.paidAmount))}</span></div>
            </div>
            {o.note && <p className="mt-4 text-xs">Note: {o.note}</p>}
            <div className="mt-10 grid grid-cols-2 gap-8 text-xs">
              <p className="border-t pt-1">Customer received by</p>
              <p className="border-t pt-1 text-right">For {s?.legalName || site.name}</p>
            </div>
          </section>
        ))}
      </div>
    </div>
  );
}
