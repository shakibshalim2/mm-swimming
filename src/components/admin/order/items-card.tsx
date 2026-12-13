import Image from "next/image";
import Link from "next/link";
import type { T } from "@/lib/admin-i18n";
import { formatPrice } from "@/lib/format";
import { Card, Pill } from "../ui";

type Props = {
  t: T;
  order: {
    items: { id: number; productId: number | null; productName: string; variantName: string | null; imageUrl: string | null; quantity: number; unitPrice: number; lineTotal: number; returned: number }[];
    subtotal: number;
    discount: number;
    couponCode: string | null;
    deliveryFee: number;
    total: number;
    paymentMethod: string;
    paymentStatus: string;
    paidAmount: number;
    paymentRef: string | null;
    bkashSender: string | null;
    bkashTrxId: string | null;
  };
};

/** What was ordered, the money, and how the customer said they paid. */
export function ItemsCard({ t, order }: Props) {
  const due = Math.max(0, order.total - order.paidAmount);
  return (
    <Card className="overflow-hidden">
      <h2 className="border-b p-4 font-bold text-ocean-deep">{t("Items", "প্রোডাক্ট")}</h2>
      <ul className="divide-y">
        {order.items.map((item) => (
          <li key={item.id} className="flex items-center gap-3 p-4">
            <span className="relative size-14 shrink-0 overflow-hidden rounded-md border bg-white">
              {item.imageUrl && <Image src={item.imageUrl} alt="" fill sizes="56px" className="object-contain p-0.5" />}
            </span>
            <span className="min-w-0 flex-1 text-sm">
              {item.productId ? (
                <Link href={`/admin/products/${item.productId}`} className="line-clamp-2 font-semibold hover:text-ocean">
                  {item.productName}
                </Link>
              ) : (
                <span className="line-clamp-2 font-semibold">{item.productName}</span>
              )}
              <span className="text-xs text-muted-foreground">
                {item.variantName ? `${item.variantName} · ` : ""}
                {item.quantity} × {formatPrice(item.unitPrice)}
              </span>
              {item.returned > 0 && (
                <span className="mt-0.5 block">
                  <Pill tone="amber">{t(`${item.returned} returned`, `${item.returned} পিস ফেরত`)}</Pill>
                </span>
              )}
            </span>
            <span className="font-bold">{formatPrice(item.lineTotal)}</span>
          </li>
        ))}
      </ul>
      <dl className="space-y-1.5 border-t bg-muted/30 p-4 text-sm">
        <div className="flex justify-between">
          <dt>{t("Subtotal", "প্রোডাক্টের দাম")}</dt>
          <dd>{formatPrice(order.subtotal)}</dd>
        </div>
        {order.discount > 0 && (
          <div className="flex justify-between text-emerald-700">
            <dt>
              {t("Discount", "ডিসকাউন্ট")}
              {order.couponCode ? ` (${t("coupon", "কুপন")} ${order.couponCode})` : ""}
            </dt>
            <dd>−{formatPrice(order.discount)}</dd>
          </div>
        )}
        <div className="flex justify-between">
          <dt>{t("Delivery", "ডেলিভারি")}</dt>
          <dd>{formatPrice(order.deliveryFee)}</dd>
        </div>
        <div className="flex justify-between text-base font-extrabold">
          <dt>
            {t("Total", "মোট")} ({order.paymentMethod === "BKASH" ? "bKash" : "COD"})
          </dt>
          <dd>{formatPrice(order.total)}</dd>
        </div>
        {order.paidAmount > 0 && (
          <>
            <div className="flex justify-between text-emerald-700">
              <dt>
                {t("Received", "পাওয়া গেছে")}
                {order.paymentRef ? ` (${order.paymentRef})` : ""}
              </dt>
              <dd>−{formatPrice(order.paidAmount)}</dd>
            </div>
            <div className="flex justify-between font-bold text-amber-700">
              <dt>{t("Collect on delivery", "ডেলিভারিতে নেবে")}</dt>
              <dd>{formatPrice(due)}</dd>
            </div>
          </>
        )}
      </dl>
      {order.paymentMethod === "BKASH" && (
        <div className="border-t bg-[#e2136e]/5 p-4 text-sm">
          <p className="font-semibold">bKash Send Money</p>
          <p className="mt-0.5">
            {t("Sent from", "পাঠানো নম্বর")}:{" "}
            <a href={`tel:${order.bkashSender}`} className="font-mono font-semibold hover:underline">
              {order.bkashSender}
            </a>
          </p>
          <p>
            TrxID: <span className="font-mono font-semibold select-all">{order.bkashTrxId}</span>
          </p>
          <p className="mt-1 font-bangla text-xs text-muted-foreground">
            {order.paymentStatus === "UNPAID"
              ? t("Check the TrxID and amount in the bKash app, then set Payment to Fully paid below.", "bKash অ্যাপে TrxID ও টাকার পরিমাণ মিলিয়ে নিচে পেমেন্ট “পুরো টাকা পাওয়া গেছে” করুন।")
              : t("Payment has been recorded.", "পেমেন্ট লেখা হয়েছে।")}
          </p>
        </div>
      )}
    </Card>
  );
}
