import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft, CircleAlert } from "lucide-react";
import { Card, PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { getPayoutParcels } from "@/lib/steadfast-payments";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Steadfast payment" };

const tk = (n: number | null) => (n === null ? "—" : `৳ ${Math.round(n).toLocaleString("en-IN")}`);

/** Parcels settled in one Steadfast payout, linked to our orders by invoice / consignment id. */
export default async function PayoutDetailPage(props: { params: Promise<{ id: string }> }) {
  const [, lang] = await Promise.all([requirePermissionPage("profit"), getAdminLang()]);
  const t = makeT(lang);
  const id = decodeURIComponent((await props.params).id);

  let parcels: Awaited<ReturnType<typeof getPayoutParcels>>["parcels"] = [];
  let error: string | null = null;
  try {
    parcels = (await getPayoutParcels(id)).parcels;
  } catch (e) {
    error = e instanceof Error ? e.message : t("Could not load from Steadfast", "Steadfast থেকে আনা যায়নি");
  }

  const orders = parcels.length
    ? await prisma.order.findMany({
        where: { OR: [{ orderNumber: { in: parcels.map((p) => p.invoice).filter(Boolean) } }, { consignmentId: { in: parcels.map((p) => p.consignmentId).filter(Boolean) } }] },
        select: { id: true, orderNumber: true, consignmentId: true, customerName: true, total: true },
      })
    : [];
  const match = (p: (typeof parcels)[number]) => orders.find((o) => (p.invoice && o.orderNumber === p.invoice) || (p.consignmentId && o.consignmentId === p.consignmentId));

  return (
    <>
      <Link href="/admin/steadfast-payments" className="mb-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ocean hover:underline">
        <ArrowLeft className="size-4" /> {t("Steadfast Payments", "স্টেডফাস্ট পেমেন্ট")}
      </Link>
      <PageHeader title={id} description={parcels.length ? t(`This payment covers ${parcels.length} parcels`, `${parcels.length} টি parcel-এর টাকা এই পেমেন্টে এসেছে`) : undefined} />
      {error && (
        <p className="mb-4 flex items-start gap-2 rounded-2xl bg-rose-50 p-4 font-bangla text-rose-800 ring-1 ring-rose-200">
          <CircleAlert className="mt-0.5 size-5 shrink-0" /> {error}
        </p>
      )}
      {!error && (
        <Card className="overflow-hidden">
          {parcels.length === 0 ? (
            <p className="p-8 text-center font-bangla text-muted-foreground">{t("Steadfast did not send the parcel list for this payment.", "এই পেমেন্টের parcel তালিকা Steadfast দেয়নি।")}</p>
          ) : (
            <ul className="divide-y">
              {parcels.map((p, i) => {
                const o = match(p);
                return (
                  <li key={`${p.consignmentId}-${i}`} className="grid grid-cols-2 gap-x-3 gap-y-1 px-4 py-3 text-sm md:grid-cols-[1fr_1fr_1.4fr_0.8fr_0.8fr_0.8fr] md:items-center md:px-5">
                    <span className="font-semibold">{p.invoice || "—"}</span>
                    <span className="font-mono text-xs text-muted-foreground">{p.consignmentId || "—"}</span>
                    <span>
                      {o ? (
                        <Link href={`/admin/orders/${o.id}`} className="font-semibold text-ocean hover:underline">
                          #{o.orderNumber} · {o.customerName}
                        </Link>
                      ) : (
                        <span className="text-muted-foreground">{t("No matching order here", "আমাদের অর্ডারের সাথে মেলেনি")}</span>
                      )}
                    </span>
                    <span>COD {tk(p.cod)}</span>
                    <span>{t("Charge", "চার্জ")} {tk(p.charge)}</span>
                    <span className="text-muted-foreground">{p.status || ""}</span>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>
      )}
    </>
  );
}
