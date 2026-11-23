"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2, RefreshCw, Save, Send, Trash2 } from "lucide-react";
import { deleteOrders, sendToSteadfast, syncCourierStatus, updateOrder } from "@/app/admin/actions/orders";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { showResult } from "./orders-table";
import { Card, ORDER_STATUSES, STATUS_LABEL, inputClass, labelClass, type OrderStatusValue } from "./ui";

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
};

export function OrderEditor({ order, steadfastReady }: { order: EditableOrder; steadfastReady: boolean }) {
  const router = useRouter();
  const [form, setForm] = useState(order);
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<string | null>(null);
  const sentToSteadfast = order.courier === "steadfast" && !!order.consignmentId;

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
      <label className={labelClass} htmlFor={`o-${key}`}>{label}</label>
      <input
        id={`o-${key}`}
        maxLength={100}
        className={inputClass}
        value={String(form[key])}
        onChange={(e) => set(key, e.target.value as never)}
        {...props}
      />
    </div>
  );

  return (
    <Card className="p-4 md:p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
        <h2 className="font-bold text-ocean-deep">Manage order</h2>
        <div className="flex flex-wrap gap-2">
          {!sentToSteadfast && (
            <Button size="sm" disabled={pending || !steadfastReady} onClick={() => run("send", () => sendToSteadfast([order.id]))}
              title={steadfastReady ? undefined : "Steadfast API key not set"}>
              {spin("send") ?? <Send />} Send to Steadfast
            </Button>
          )}
          {sentToSteadfast && (
            <Button size="sm" variant="outline" disabled={pending} onClick={() => run("sync", () => syncCourierStatus([order.id]))}>
              {spin("sync") ?? <RefreshCw />} Sync courier status
            </Button>
          )}
        </div>
      </div>

      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("save", () => updateOrder(form));
        }}
        className="space-y-5"
      >
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="o-status">Order status</label>
            <select id="o-status" className={inputClass} value={form.status} onChange={(e) => set("status", e.target.value as OrderStatusValue)}>
              {ORDER_STATUSES.map((s) => <option key={s} value={s}>{STATUS_LABEL[s]}</option>)}
            </select>
          </div>
          {text("deliveryFee", "Delivery fee (৳)", {
            type: "number",
            min: 0,
            value: String(form.deliveryFee),
            onChange: (e) => set("deliveryFee", Math.max(0, Number(e.target.value) || 0)),
          })}
          {text("discount", "Discount (৳)", {
            type: "number",
            min: 0,
            value: String(form.discount),
            onChange: (e) => set("discount", Math.max(0, Math.round(Number(e.target.value)) || 0)),
          })}
        </div>

        <fieldset className="grid gap-4 sm:grid-cols-2">
          <legend className="mb-2 text-sm font-bold text-ocean-deep">Customer & address</legend>
          {text("customerName", "Name")}
          {text("phone", "Phone")}
          {text("email", "Email")}
          {text("cityName", "City")}
          {text("zoneName", "Zone")}
          {text("areaName", "Area")}
          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor="o-address">Address</label>
            <textarea id="o-address" maxLength={300} rows={2} className={cn(inputClass, "h-auto py-2")} value={form.address} onChange={(e) => set("address", e.target.value)} />
          </div>
          <div className="sm:col-span-2">
            <label className={labelClass} htmlFor="o-note">Customer note (also sent to courier)</label>
            <textarea id="o-note" maxLength={500} rows={2} className={cn(inputClass, "h-auto py-2")} value={form.note} onChange={(e) => set("note", e.target.value)} />
          </div>
        </fieldset>

        <fieldset className="grid gap-4 sm:grid-cols-3">
          <legend className="mb-2 text-sm font-bold text-ocean-deep">Courier (manual)</legend>
          <div>
            <label className={labelClass} htmlFor="o-courier">Courier</label>
            <input id="o-courier" maxLength={50} list="courier-names" className={inputClass} value={form.courier} disabled={sentToSteadfast}
              onChange={(e) => set("courier", e.target.value)} placeholder="steadfast, pathao, redx…" />
            <datalist id="courier-names">
              <option value="steadfast" /><option value="pathao" /><option value="redx" /><option value="sundarban" /><option value="self" />
            </datalist>
          </div>
          {text("trackingCode", "Tracking code", { disabled: sentToSteadfast })}
          {text("consignmentId", "Consignment ID", { disabled: sentToSteadfast })}
        </fieldset>

        <div>
          <label className={labelClass} htmlFor="o-adminNote">Admin note (private)</label>
          <textarea id="o-adminNote" maxLength={1000} rows={2} className={cn(inputClass, "h-auto py-2")} value={form.adminNote} onChange={(e) => set("adminNote", e.target.value)} />
        </div>

        <div className="flex flex-wrap items-center justify-between gap-2 border-t pt-4">
          <ConfirmButton
            title="এই অর্ডার ডিলিট করবেন?"
            description="ডিলিট করা অর্ডার আর ফেরত আনা যাবে না।"
            onConfirm={() => run("delete", () => deleteOrders([order.id]), () => router.push("/admin/orders"))}
            disabled={pending}
          >
            {spin("delete") ?? <Trash2 />} Delete order
          </ConfirmButton>
          <Button type="submit" disabled={pending}>
            {spin("save") ?? <Save />} Save changes
          </Button>
        </div>
      </form>
    </Card>
  );
}
