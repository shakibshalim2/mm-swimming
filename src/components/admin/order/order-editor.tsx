"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, Save, Send, Trash2 } from "lucide-react";
import { deleteOrders, sendToSteadfast, syncCourierStatus, updateOrder } from "@/app/admin/actions/orders";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "../confirm-button";
import { showResult } from "../orders-table";
import { useT } from "../prefs";
import { Card, ORDER_STATUSES, STATUS_LABEL, inputClass, labelClass, type OrderStatusValue } from "../ui";

export type PaymentStatusValue = "UNPAID" | "PARTIAL" | "PAID";

type EditableOrder = {
  id: number;
  customerName: string;
  phone: string;
  email: string;
  cityName: string;
  zoneName: string;
  areaName: string;
  address: string;
  note: string;
  adminNote: string;
  status: OrderStatusValue;
  deliveryFee: number;
  discount: number;
  courier: string;
  trackingCode: string;
  consignmentId: string;
  paymentStatus: PaymentStatusValue;
  paidAmount: number;
  paymentRef: string;
  cancelReason: string;
};

const COURIERS = ["steadfast", "Pathao", "RedX", "Sundarban Courier", "SA Paribahan", "Self pickup"];

export function OrderEditor({
  order,
  subtotal,
  steadfastReady,
  canDelete,
}: {
  order: EditableOrder;
  subtotal: number;
  steadfastReady: boolean;
  canDelete: boolean;
}) {
  const router = useRouter();
  const t = useT();
  const [form, setForm] = useState(order);
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<string | null>(null);
  const sentToSteadfast = order.courier === "steadfast" && !!order.consignmentId;
  const locked = order.status === "CANCELLED";
  const total = subtotal - form.discount + form.deliveryFee;
  const paid = form.paymentStatus === "PAID" ? total : form.paymentStatus === "UNPAID" ? 0 : form.paidAmount;
  // Same rule as the server: only orders that never went anywhere
  const deletable = (order.status === "PENDING" || order.status === "CANCELLED") && !order.consignmentId && order.paidAmount === 0;

  const set = <K extends keyof EditableOrder>(key: K, value: EditableOrder[K]) => setForm((f) => ({ ...f, [key]: value }));

  const run = (name: string, fn: () => Promise<{ ok: boolean; message: string; details?: string[] }>, after?: () => void) => {
    setRunning(name);
    startTransition(async () => {
      const result = await fn();
      showResult(result);
      setRunning(null);
      if (result.ok) after?.();
    });
  };
  const spin = (name: string) => (pending && running === name ? <Loader2 className="animate-spin" /> : null);

  const text = (key: keyof EditableOrder, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className={labelClass} htmlFor={`o-${key}`}>
        {label}
      </label>
      <input id={`o-${key}`} maxLength={100} className={inputClass} value={String(form[key])} onChange={(e) => set(key, e.target.value as never)} {...props} />
    </div>
  );
  const section = "mb-3 text-sm font-bold text-ocean-deep";

  return (
    <Card className="p-4 md:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-ocean-deep">{t("Manage order", "অর্ডার পরিচালনা")}</h2>
        <div className="flex flex-wrap gap-2">
          {!sentToSteadfast && !locked && (
            <Button
              size="sm"
              disabled={pending || !steadfastReady}
              onClick={() => run("send", () => sendToSteadfast([order.id]))}
              title={steadfastReady ? undefined : t("Add the Steadfast key in Integrations first", "আগে Integrations-এ Steadfast key দিন")}
            >
              {spin("send") ?? <Send />} {t("Send to Steadfast", "Steadfast-এ পাঠান")}
            </Button>
          )}
          {sentToSteadfast && (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run("sync", () => syncCourierStatus([order.id]))}>
              {spin("sync") ?? <RefreshCw />} {t("Check courier status", "কুরিয়ারের অবস্থা আনুন")}
            </Button>
          )}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("save", () => updateOrder(form));
        }}
        className="space-y-6"
      >
        <section>
          <h3 className={section}>{t("Status", "অবস্থা")}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            <div>
              <label className={labelClass} htmlFor="o-status">
                {t("Order status", "অর্ডারের স্ট্যাটাস")}
              </label>
              <select id="o-status" className={inputClass} value={form.status} disabled={locked} onChange={(e) => set("status", e.target.value as OrderStatusValue)}>
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
              {locked && <p className="mt-1 font-bangla text-xs text-muted-foreground">{t("A cancelled order cannot be reopened.", "বাতিল অর্ডার আর চালু করা যায় না।")}</p>}
            </div>
            {form.status === "CANCELLED" && !locked && (
              <div>
                <label className={labelClass} htmlFor="o-cancel">
                  {t("Why cancelled?", "বাতিলের কারণ")}
                </label>
                <input
                  id="o-cancel"
                  maxLength={300}
                  className={inputClass}
                  value={form.cancelReason}
                  placeholder={t("e.g. customer did not pick up the phone", "যেমন: কাস্টমার ফোন ধরেননি")}
                  onChange={(e) => set("cancelReason", e.target.value)}
                />
                <p className="mt-1 font-bangla text-xs text-muted-foreground">{t("Its stock goes back on sale.", "এর স্টক আবার বিক্রিতে ফিরে যাবে।")}</p>
              </div>
            )}
          </div>
        </section>

        <section className="rounded-xl bg-muted/40 p-3 md:p-4">
          <h3 className={section}>{t("Money", "টাকা")}</h3>
          <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
            {text("deliveryFee", t("Delivery fee (৳)", "ডেলিভারি চার্জ (৳)"), {
              type: "number",
              min: 0,
              value: String(form.deliveryFee),
              onChange: (e) => set("deliveryFee", Math.max(0, Math.round(Number(e.target.value)) || 0)),
            })}
            {text("discount", t("Discount (৳)", "ডিসকাউন্ট (৳)"), {
              type: "number",
              min: 0,
              value: String(form.discount),
              onChange: (e) => set("discount", Math.max(0, Math.round(Number(e.target.value)) || 0)),
            })}
            <div>
              <label className={labelClass} htmlFor="o-pay">
                {t("Payment", "পেমেন্ট")}
              </label>
              <select id="o-pay" className={inputClass} value={form.paymentStatus} onChange={(e) => set("paymentStatus", e.target.value as PaymentStatusValue)}>
                <option value="UNPAID">{t("Unpaid (collect on delivery)", "বাকি (ডেলিভারিতে নেবে)")}</option>
                <option value="PARTIAL">{t("Partial advance", "আংশিক অগ্রিম")}</option>
                <option value="PAID">{t("Fully paid", "পুরো টাকা পাওয়া গেছে")}</option>
              </select>
            </div>
            {form.paymentStatus === "PARTIAL" &&
              text("paidAmount", t("Advance received (৳)", "অগ্রিম পাওয়া (৳)"), {
                type: "number",
                min: 0,
                value: String(form.paidAmount),
                onChange: (e) => set("paidAmount", Math.max(0, Math.round(Number(e.target.value)) || 0)),
              })}
            {form.paymentStatus !== "UNPAID" && text("paymentRef", t("Transaction reference (bKash / bank)", "ট্রানজেকশন রেফারেন্স (bKash / ব্যাংক)"), { placeholder: "TrxID" })}
          </div>
          <dl className="mt-3 grid grid-cols-3 gap-2 text-center text-sm">
            <div className="rounded-lg bg-card p-2 ring-1 ring-border">
              <dt className="text-xs text-muted-foreground">{t("Total", "মোট")}</dt>
              <dd className="font-bold">{formatPrice(Math.max(0, total))}</dd>
            </div>
            <div className="rounded-lg bg-card p-2 ring-1 ring-border">
              <dt className="text-xs text-muted-foreground">{t("Received", "পাওয়া গেছে")}</dt>
              <dd className="font-bold text-emerald-700">{formatPrice(paid)}</dd>
            </div>
            <div className="rounded-lg bg-card p-2 ring-1 ring-border">
              <dt className="text-xs text-muted-foreground">{t("Collect on delivery", "ডেলিভারিতে নেবে")}</dt>
              <dd className="font-bold text-amber-700">{formatPrice(Math.max(0, total - paid))}</dd>
            </div>
          </dl>
          <p className="mt-2 font-bangla text-xs text-muted-foreground">
            {t("Mark it paid only after checking the money arrived. The courier collects only the amount still due.", "টাকা সত্যিই এসেছে কিনা মিলিয়ে তারপর Paid দিন। কুরিয়ার শুধু বাকি টাকাটাই নেবে।")}
          </p>
        </section>

        <section>
          <h3 className={section}>{t("Customer & address", "কাস্টমার ও ঠিকানা")}</h3>
          <div className="grid gap-4 sm:grid-cols-2">
            {text("customerName", t("Name", "নাম"))}
            {text("phone", t("Phone", "ফোন"), { type: "tel", inputMode: "tel" })}
            {text("email", t("Email", "ইমেইল"), { type: "email" })}
            {text("cityName", t("District / city", "জেলা / শহর"))}
            {text("zoneName", t("Thana / zone", "থানা / জোন"))}
            {text("areaName", t("Area", "এলাকা"))}
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="o-address">
                {t("Address", "ঠিকানা")}
              </label>
              <textarea id="o-address" maxLength={300} rows={2} className={cn(inputClass, "h-auto py-2")} value={form.address} onChange={(e) => set("address", e.target.value)} />
            </div>
            <div className="sm:col-span-2">
              <label className={labelClass} htmlFor="o-note">
                {t("Customer note (also sent to the courier)", "কাস্টমারের নোট (কুরিয়ারেও যাবে)")}
              </label>
              <textarea id="o-note" maxLength={500} rows={2} className={cn(inputClass, "h-auto py-2")} value={form.note} onChange={(e) => set("note", e.target.value)} />
            </div>
          </div>
        </section>

        <section>
          <h3 className={section}>{t("Courier (other than Steadfast)", "কুরিয়ার (Steadfast ছাড়া অন্য)")}</h3>
          <div className="grid gap-4 sm:grid-cols-3">
            <div>
              <label className={labelClass} htmlFor="o-courier">
                {t("Courier", "কুরিয়ার")}
              </label>
              <input
                id="o-courier"
                maxLength={50}
                list="courier-names"
                className={inputClass}
                value={form.courier}
                disabled={sentToSteadfast}
                onChange={(e) => set("courier", e.target.value)}
                placeholder={t("Pick or type", "বাছুন বা লিখুন")}
              />
              <datalist id="courier-names">
                {COURIERS.map((c) => (
                  <option key={c} value={c} />
                ))}
              </datalist>
            </div>
            {text("trackingCode", t("Tracking code", "ট্র্যাকিং কোড"), { disabled: sentToSteadfast })}
            {text("consignmentId", t("Consignment ID", "কনসাইনমেন্ট আইডি"), { disabled: sentToSteadfast })}
          </div>
          <p className="mt-1 font-bangla text-xs text-muted-foreground">
            {t("Sent with another courier? Fill these in, save, then set the status to Shipped.", "অন্য কুরিয়ারে পাঠালে এগুলো লিখে Save করুন, তারপর স্ট্যাটাস Shipped দিন।")}
          </p>
        </section>

        <div>
          <label className={labelClass} htmlFor="o-adminNote">
            {t("Admin note (only admins see it)", "অ্যাডমিন নোট (শুধু অ্যাডমিন দেখবেন)")}
          </label>
          <textarea id="o-adminNote" maxLength={1000} rows={2} className={cn(inputClass, "h-auto py-2")} value={form.adminNote} onChange={(e) => set("adminNote", e.target.value)} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          {canDelete && deletable ? (
            <ConfirmButton
              title={t("Delete this order?", "এই অর্ডার ডিলিট করবেন?")}
              description={t("A deleted order cannot be brought back. Its stock goes back on sale.", "ডিলিট করা অর্ডার আর ফেরত আনা যাবে না। এর স্টক আবার বিক্রিতে ফিরে যাবে।")}
              onConfirm={() => run("delete", () => deleteOrders([order.id]), () => router.push("/admin/orders"))}
              disabled={pending}
            >
              {spin("delete") ?? <Trash2 />} {t("Delete order", "অর্ডার ডিলিট")}
            </ConfirmButton>
          ) : (
            <p className="max-w-sm font-bangla text-xs text-muted-foreground">
              {canDelete && t("Only Pending or Cancelled orders that are not with the courier and have no payment can be deleted.", "শুধু Pending বা Cancelled, কুরিয়ারে না যাওয়া ও টাকা জমা না হওয়া অর্ডার মোছা যায়।")}
            </p>
          )}
          <Button type="submit" disabled={pending}>
            {spin("save") ?? <Save />} {t("Save changes", "সেভ করুন")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
