import { Truck } from "lucide-react";
import type { T } from "@/lib/admin-i18n";
import { formatDateTime } from "@/lib/format";
import { steadfastTrackingUrl } from "@/lib/steadfast";
import { Card } from "../ui";

type Props = {
  t: T;
  order: {
    courier: string | null;
    consignmentId: string | null;
    trackingCode: string | null;
    courierStatus: string | null;
    courierMessage: string | null;
    courierUpdatedAt: Date | null;
    sentToCourierAt: Date | null;
    courierError: string | null;
  };
};

/** Where the parcel is, as the courier last reported. */
export function CourierCard({ t, order }: Props) {
  const row = (label: string, value: React.ReactNode, mono = false) => (
    <div className="flex justify-between gap-2">
      <dt className="text-muted-foreground">{label}</dt>
      <dd className={mono ? "font-mono" : "font-semibold"}>{value}</dd>
    </div>
  );
  return (
    <Card className="p-4">
      <h2 className="mb-3 flex items-center gap-2 font-bold text-ocean-deep">
        <Truck className="size-4 text-ocean" /> {t("Courier", "কুরিয়ার")}
      </h2>
      {order.consignmentId || order.trackingCode ? (
        <dl className="space-y-1 text-sm">
          {row(t("Courier", "কুরিয়ার"), order.courier === "steadfast" ? "Steadfast" : order.courier)}
          {order.consignmentId && row(t("Consignment", "কনসাইনমেন্ট"), order.consignmentId, true)}
          {order.trackingCode &&
            row(
              t("Tracking", "ট্র্যাকিং"),
              order.courier === "steadfast" ? (
                <a href={steadfastTrackingUrl(order.trackingCode)} target="_blank" rel="noopener noreferrer" className="text-ocean hover:underline">
                  {order.trackingCode}
                </a>
              ) : (
                order.trackingCode
              ),
              true,
            )}
          {order.courierStatus && row(t("Courier status", "কুরিয়ারের অবস্থা"), order.courierStatus.replaceAll("_", " "))}
          {order.courierMessage && <p className="rounded-md bg-muted p-2 text-xs">{order.courierMessage}</p>}
          {order.courierUpdatedAt && row(t("Updated", "আপডেট"), formatDateTime(order.courierUpdatedAt))}
          {order.sentToCourierAt && row(t("Sent", "পাঠানো"), formatDateTime(order.sentToCourierAt))}
        </dl>
      ) : (
        <p className="font-bangla text-sm text-muted-foreground">{t("Not sent to a courier yet.", "এখনো কুরিয়ারে পাঠানো হয়নি।")}</p>
      )}
      {order.courierError && (
        <p className="mt-3 rounded-md bg-destructive/10 p-2 text-xs text-destructive">
          <span className="font-semibold">{t("Last error", "শেষ সমস্যা")}:</span> {order.courierError}
        </p>
      )}
    </Card>
  );
}
