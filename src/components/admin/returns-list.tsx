"use client";

import { useState } from "react";
import Link from "next/link";
import { Loader2, Wallet } from "lucide-react";
import { markRefundPaid } from "@/app/admin/actions/returns";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useT } from "./prefs";
import { Card, Pill, inputClass } from "./ui";
import { useAction } from "./use-action";

export type ReturnRow = {
  id: number;
  reference: string;
  orderId: number;
  orderNumber: string;
  customer: string;
  phone: string;
  reason: string;
  items: string;
  refundAmount: number;
  refundStatus: string;
  due: string | null;
  overdue: boolean;
  paidInfo: string | null;
  createdAt: string;
};

/** All returns; money still owed comes first and turns red once its 10 days are up. */
export function ReturnsList({ rows, canPay }: { rows: ReturnRow[]; canPay: boolean }) {
  const t = useT();
  const { run, busy, pending } = useAction();
  const [pay, setPay] = useState<{ id: number; method: string; ref: string } | null>(null);

  if (!rows.length) return <Card className="p-10 text-center font-bangla text-muted-foreground">{t("No returns here.", "এখানে কোনো ফেরত নেই।")}</Card>;
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {rows.map((r) => (
        <li key={r.id}>
          <Card className={cn("h-full p-4", r.overdue && "ring-2 ring-rose-300")}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-bold text-ocean-deep">{r.reference}</span>
              {r.refundStatus === "DUE" && <Pill tone={r.overdue ? "red" : "amber"}>{t(`Owe ${formatPrice(r.refundAmount)}`, `ফেরত দিতে হবে ${formatPrice(r.refundAmount)}`)}</Pill>}
              {r.refundStatus === "PAID" && <Pill tone="green">{t(`Refunded ${formatPrice(r.refundAmount)}`, `${formatPrice(r.refundAmount)} ফেরত দেওয়া`)}</Pill>}
              {r.refundStatus === "NONE" && <Pill>{t("No refund", "টাকা ফেরত নেই")}</Pill>}
            </div>
            <p className="mt-1 text-sm">
              <Link href={`/admin/orders/${r.orderId}`} className="font-semibold text-ocean hover:underline">
                {r.orderNumber}
              </Link>{" "}
              · {r.customer} ·{" "}
              <a href={`tel:${r.phone}`} className="hover:underline">
                {r.phone}
              </a>
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              {r.createdAt} · {r.reason}
            </p>
            <p className="mt-1 text-xs">{r.items}</p>
            {r.refundStatus === "DUE" && r.due && (
              <p className={cn("mt-2 text-xs font-semibold", r.overdue ? "text-rose-700" : "text-amber-700")}>
                {r.overdue ? t(`Overdue since ${r.due}`, `${r.due} তারিখ পার হয়ে গেছে`) : t(`Pay by ${r.due}`, `${r.due}-এর মধ্যে দিন`)}
              </p>
            )}
            {r.paidInfo && <p className="mt-2 text-xs text-muted-foreground">{r.paidInfo}</p>}
            {canPay &&
              r.refundStatus === "DUE" &&
              (pay?.id === r.id ? (
                <form
                  className="mt-3 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
                  onSubmit={(e) => {
                    e.preventDefault();
                    run(`p${r.id}`, () => markRefundPaid({ returnId: r.id, method: pay.method, ref: pay.ref }), () => setPay(null));
                  }}
                >
                  <input className={inputClass} required maxLength={50} placeholder={t("How (bKash, cash…)", "কীভাবে (bKash, নগদ…)")} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })} />
                  <input className={inputClass} maxLength={100} placeholder={t("Reference (optional)", "রেফারেন্স (ঐচ্ছিক)")} value={pay.ref} onChange={(e) => setPay({ ...pay, ref: e.target.value })} />
                  <Button type="submit" size="sm" className="h-10 sm:h-9" disabled={pending}>
                    {busy(`p${r.id}`) ? <Loader2 className="animate-spin" /> : <Wallet />} {t("Paid", "দিয়েছি")}
                  </Button>
                </form>
              ) : (
                <Button size="sm" className="mt-3" onClick={() => setPay({ id: r.id, method: "", ref: "" })}>
                  <Wallet /> {t("Mark refund as paid", "টাকা ফেরত দিয়েছি")}
                </Button>
              ))}
          </Card>
        </li>
      ))}
    </ul>
  );
}
