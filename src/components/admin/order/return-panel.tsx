"use client";

import { useState } from "react";
import { Loader2, PackageX, Save, Wallet } from "lucide-react";
import { markRefundPaid, recordReturn } from "@/app/admin/actions/returns";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { useT } from "../prefs";
import { Card, Pill, inputClass, labelClass } from "../ui";
import { useAction } from "../use-action";

export type ReturnLine = { id: number; name: string; ordered: number; returned: number };
export type ReturnRecord = {
  id: number;
  reference: string;
  reason: string;
  note: string | null;
  refundAmount: number;
  refundStatus: string;
  refundDue: string | null;
  overdue: boolean;
  refundedAt: string | null;
  refundMethod: string | null;
  createdAt: string;
  createdBy: string;
  items: { name: string; quantity: number; restocked: boolean }[];
};

/** Goods that came back and money paid back. Good pieces go back into stock by themselves. */
export function ReturnPanel({ orderId, canRecord, lines, records }: { orderId: number; canRecord: boolean; lines: ReturnLine[]; records: ReturnRecord[] }) {
  const t = useT();
  const { run, busy, pending } = useAction();
  const [open, setOpen] = useState(false);
  const blank = () => ({ reason: "", note: "", refund: "", qty: Object.fromEntries(lines.map((l) => [l.id, ""])) as Record<number, string>, good: Object.fromEntries(lines.map((l) => [l.id, true])) as Record<number, boolean> });
  const [f, setF] = useState(blank);
  const [pay, setPay] = useState<{ id: number; method: string; ref: string } | null>(null);
  const anyLeft = lines.some((l) => l.ordered > l.returned);

  if (!records.length && !canRecord) return null;
  return (
    <Card className="p-4">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold text-ocean-deep">
          <PackageX className="size-4 text-ocean" /> {t("Returns & refunds", "ফেরত ও Refund")}
        </h2>
        {canRecord && anyLeft && !open && (
          <Button size="sm" variant="outline" onClick={() => setOpen(true)}>
            {t("Record a return", "ফেরত লিখুন")}
          </Button>
        )}
      </div>

      {records.length === 0 && !open && <p className="font-bangla text-sm text-muted-foreground">{t("Nothing has come back for this order.", "এই অর্ডারের কিছু ফেরত আসেনি।")}</p>}

      <ul className="space-y-3">
        {records.map((r) => (
          <li key={r.id} className={cn("rounded-xl border p-3 text-sm", r.overdue && "border-rose-300 bg-rose-50")}>
            <div className="flex flex-wrap items-center gap-2">
              <span className="font-semibold">{r.reference}</span>
              {r.refundStatus === "DUE" && <Pill tone={r.overdue ? "red" : "amber"}>{t(`Refund due ${formatPrice(r.refundAmount)}`, `ফেরত দিতে হবে ${formatPrice(r.refundAmount)}`)}</Pill>}
              {r.refundStatus === "PAID" && <Pill tone="green">{t(`Refunded ${formatPrice(r.refundAmount)}`, `${formatPrice(r.refundAmount)} ফেরত দেওয়া হয়েছে`)}</Pill>}
              {r.refundStatus === "NONE" && <Pill>{t("No refund", "টাকা ফেরত নেই")}</Pill>}
            </div>
            <p className="mt-1 text-xs text-muted-foreground">
              {r.createdAt} · {r.createdBy} · {r.reason}
            </p>
            <ul className="mt-1 text-xs">
              {r.items.map((i) => (
                <li key={i.name}>
                  {i.name} × {i.quantity} · {i.restocked ? t("back in stock", "স্টকে ফেরত") : t("damaged", "নষ্ট")}
                </li>
              ))}
            </ul>
            {r.note && <p className="mt-1 font-bangla text-xs">{r.note}</p>}
            {r.refundStatus === "DUE" && (
              <p className={cn("mt-1 text-xs font-semibold", r.overdue ? "text-rose-700" : "text-amber-700")}>
                {r.overdue ? t(`Overdue since ${r.refundDue}`, `${r.refundDue} তারিখ পার হয়ে গেছে`) : t(`Pay by ${r.refundDue}`, `${r.refundDue}-এর মধ্যে দিন`)}
              </p>
            )}
            {r.refundStatus === "PAID" && (
              <p className="mt-1 text-xs text-muted-foreground">
                {r.refundedAt} · {r.refundMethod}
              </p>
            )}
            {canRecord && r.refundStatus === "DUE" && (pay?.id === r.id ? (
              <form
                className="mt-2 grid gap-2 sm:grid-cols-[1fr_1fr_auto]"
                onSubmit={(e) => {
                  e.preventDefault();
                  run(`pay${r.id}`, () => markRefundPaid({ returnId: r.id, method: pay.method, ref: pay.ref }), () => setPay(null));
                }}
              >
                <input className={inputClass} required maxLength={50} placeholder={t("How (bKash, cash…)", "কীভাবে (bKash, নগদ…)")} value={pay.method} onChange={(e) => setPay({ ...pay, method: e.target.value })} />
                <input className={inputClass} maxLength={100} placeholder={t("Reference (optional)", "রেফারেন্স (ঐচ্ছিক)")} value={pay.ref} onChange={(e) => setPay({ ...pay, ref: e.target.value })} />
                <Button type="submit" size="sm" className="h-10 sm:h-9" disabled={pending}>
                  {busy(`pay${r.id}`) ? <Loader2 className="animate-spin" /> : <Wallet />} {t("Paid", "দিয়েছি")}
                </Button>
              </form>
            ) : (
              <Button size="sm" className="mt-2" onClick={() => setPay({ id: r.id, method: "", ref: "" })}>
                <Wallet /> {t("Mark refund as paid", "টাকা ফেরত দিয়েছি")}
              </Button>
            ))}
          </li>
        ))}
      </ul>

      {open && (
        <form
          className="mt-3 space-y-3 rounded-xl bg-muted/40 p-3"
          onSubmit={(e) => {
            e.preventDefault();
            run(
              "ret",
              () =>
                recordReturn({
                  orderId,
                  reason: f.reason,
                  note: f.note,
                  refundAmount: Math.max(0, Math.round(Number(f.refund) || 0)),
                  items: lines.map((l) => ({ orderItemId: l.id, quantity: Math.max(0, Math.round(Number(f.qty[l.id]) || 0)), good: f.good[l.id] })),
                }),
              () => {
                setOpen(false);
                setF(blank());
              },
            );
          }}
        >
          <p className="font-semibold">{t("Which items came back?", "কোন পণ্য ফেরত এসেছে?")}</p>
          <ul className="space-y-2">
            {lines.map((l) => {
              const left = l.ordered - l.returned;
              return (
                <li key={l.id} className="grid grid-cols-[1fr_5rem] items-center gap-2 text-sm sm:grid-cols-[1fr_5rem_auto]">
                  <span className="min-w-0">
                    <span className="line-clamp-1 font-semibold">{l.name}</span>
                    <span className="text-xs text-muted-foreground">{t(`up to ${left}`, `সর্বোচ্চ ${left}`)}</span>
                  </span>
                  <input
                    type="number"
                    min={0}
                    max={left}
                    disabled={left === 0}
                    aria-label={t(`${l.name}: pieces back`, `${l.name}: কত পিস ফেরত`)}
                    className={inputClass}
                    value={f.qty[l.id]}
                    onChange={(e) => setF({ ...f, qty: { ...f.qty, [l.id]: e.target.value } })}
                  />
                  <label className="col-span-2 flex items-center gap-1.5 text-xs font-semibold sm:col-span-1">
                    <input type="checkbox" className="size-4 accent-[var(--ocean)]" checked={f.good[l.id]} onChange={(e) => setF({ ...f, good: { ...f.good, [l.id]: e.target.checked } })} />
                    {t("Good: back to stock", "ভালো আছে: স্টকে যোগ")}
                  </label>
                </li>
              );
            })}
          </ul>
          <div className="grid gap-3 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="ret-reason">
                {t("Reason", "কারণ")}
              </label>
              <input id="ret-reason" required maxLength={200} className={inputClass} placeholder={t("e.g. wrong size, damaged", "যেমন: ভুল সাইজ, নষ্ট")} value={f.reason} onChange={(e) => setF({ ...f, reason: e.target.value })} />
            </div>
            <div>
              <label className={labelClass} htmlFor="ret-refund">
                {t("Money to pay back (৳)", "ফেরত দিতে হবে (৳)")}
              </label>
              <input id="ret-refund" type="number" min={0} className={inputClass} placeholder="0" value={f.refund} onChange={(e) => setF({ ...f, refund: e.target.value })} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="ret-note">
                {t("Note (optional)", "নোট (ঐচ্ছিক)")}
              </label>
              <input id="ret-note" maxLength={500} className={inputClass} value={f.note} onChange={(e) => setF({ ...f, note: e.target.value })} />
            </div>
          </div>
          <p className="font-bangla text-xs text-muted-foreground">
            {t("If everything comes back, the order becomes Returned. A refund has 10 days before it shows red.", "সব পণ্য ফেরত এলে অর্ডার Returned হয়ে যাবে। টাকা ফেরতের জন্য ১০ দিন সময়, তারপর লাল দেখাবে।")}
          </p>
          <div className="flex gap-2">
            <Button type="submit" disabled={pending}>
              {busy("ret") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save return", "ফেরত সেভ করুন")}
            </Button>
            <Button type="button" variant="outline" onClick={() => setOpen(false)}>
              {t("Cancel", "বাতিল")}
            </Button>
          </div>
        </form>
      )}
    </Card>
  );
}
