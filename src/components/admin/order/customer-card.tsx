import Link from "next/link";
import { MessageCircle, Phone } from "lucide-react";
import type { T } from "@/lib/admin-i18n";
import { formatDateTime, formatPrice } from "@/lib/format";
import { Card, Pill, SOURCE_LABEL, StatusBadge, type OrderSourceValue, type OrderStatusValue } from "../ui";

type Props = {
  t: T;
  order: { customerName: string; phone: string; email: string | null; address: string; areaName: string | null; zoneName: string; cityName: string; note: string | null; source: OrderSourceValue };
  previous: { id: number; orderNumber: string; status: OrderStatusValue; total: number; createdAt: Date }[];
  counts: { all: number; delivered: number; failed: number };
};

const waNumber = (phone: string) => `88${phone.replace(/\D/g, "").replace(/^88/, "")}`;

/** Who ordered, where it goes, and how this phone number has ordered before. */
export function CustomerCard({ t, order, previous, counts }: Props) {
  return (
    <Card className="p-4">
      <h2 className="mb-3 font-bold text-ocean-deep">{t("Customer", "কাস্টমার")}</h2>
      <p className="font-semibold">{order.customerName}</p>
      <div className="mt-1 flex flex-wrap gap-2">
        <a href={`tel:${order.phone}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-shallow px-3 text-sm font-semibold text-ocean">
          <Phone className="size-4" /> {order.phone}
        </a>
        <a href={`https://wa.me/${waNumber(order.phone)}`} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-50 px-3 text-sm font-semibold text-emerald-700">
          <MessageCircle className="size-4" /> WhatsApp
        </a>
      </div>
      {order.email && <p className="mt-2 text-sm text-muted-foreground">{order.email}</p>}
      <p className="mt-3 text-sm">{order.address}</p>
      <p className="text-sm text-muted-foreground">{[order.areaName, order.zoneName, order.cityName].filter(Boolean).join(", ")}</p>
      {order.note && (
        <p className="mt-3 rounded-md bg-amber-50 p-2 text-sm text-amber-900">
          <span className="font-semibold">{t("Customer note", "কাস্টমারের নোট")}:</span> {order.note}
        </p>
      )}

      <div className="mt-4 border-t pt-3">
        <p className="mb-2 flex flex-wrap items-center gap-1.5 text-xs">
          <Pill tone="blue">
            {t("Source", "সোর্স")}: {SOURCE_LABEL[order.source]}
          </Pill>
          {counts.all === 0 ? (
            <Pill>{t("New customer", "নতুন কাস্টমার")}</Pill>
          ) : (
            <>
              <Pill>
                {t("Earlier orders", "আগের অর্ডার")} {counts.all}
              </Pill>
              {counts.delivered > 0 && <Pill tone="green">Delivered {counts.delivered}</Pill>}
              {counts.failed > 0 && <Pill tone="red">Returned/Cancelled {counts.failed}</Pill>}
            </>
          )}
        </p>
        {previous.length > 0 && (
          <>
            <p className="mb-1 text-xs font-semibold text-muted-foreground">{t("Customer history", "কাস্টমারের আগের অর্ডার")}</p>
            <ul className="divide-y rounded-lg border text-sm">
              {previous.map((p) => (
                <li key={p.id}>
                  <Link href={`/admin/orders/${p.id}`} className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 px-3 py-2 hover:bg-muted/60">
                    <span className="font-semibold text-ocean">{p.orderNumber}</span>
                    <StatusBadge status={p.status} />
                    <span className="w-full text-xs text-muted-foreground">
                      {formatDateTime(p.createdAt)} · {formatPrice(p.total)}
                    </span>
                  </Link>
                </li>
              ))}
            </ul>
            {counts.all > previous.length && (
              <Link href={`/admin/orders?q=${order.phone}`} className="mt-2 inline-block text-xs font-semibold text-ocean hover:underline">
                {t(`See all ${counts.all}`, `সব ${counts.all}টি দেখুন`)}
              </Link>
            )}
          </>
        )}
      </div>
    </Card>
  );
}
