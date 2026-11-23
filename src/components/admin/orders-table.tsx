"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { Download, Loader2, Printer, RefreshCw, Send, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import {
  deleteOrders,
  sendToSteadfast,
  setOrdersStatus,
  syncCourierStatus,
  type ActionResult,
} from "@/app/admin/actions/orders";
import { Button } from "@/components/ui/button";
import { formatDateTime, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import {
  Card,
  ORDER_STATUSES,
  Pill,
  SOURCE_LABEL,
  STATUS_LABEL,
  StatusBadge,
  inputClass,
  type OrderSourceValue,
  type OrderStatusValue,
} from "./ui";

export type OrderRow = {
  id: number;
  orderNumber: string;
  customerName: string;
  phone: string;
  location: string;
  total: number;
  itemCount: number;
  status: OrderStatusValue;
  courier: string | null;
  trackingCode: string | null;
  courierStatus: string | null;
  courierError: string | null;
  source: OrderSourceValue;
  createdAt: string;
};

export function showResult(result: ActionResult) {
  const description = result.details?.length ? result.details.join("\n") : undefined;
  if (result.ok) toast.success(result.message, { description });
  else toast.error(result.message, { description, duration: 10000 });
}

function CourierCell({ o }: { o: OrderRow }) {
  if (o.trackingCode || o.courier) {
    return (
      <div className="space-y-0.5">
        <Pill tone="blue">{o.courier ?? "courier"}</Pill>
        {o.trackingCode && <p className="font-mono text-xs">{o.trackingCode}</p>}
        {o.courierStatus && <p className="text-xs text-muted-foreground">{o.courierStatus.replaceAll("_", " ")}</p>}
      </div>
    );
  }
  if (o.courierError) {
    return (
      <span title={o.courierError}>
        <Pill tone="red">Failed</Pill>
      </span>
    );
  }
  return <span className="text-xs text-muted-foreground">—</span>;
}

export function OrdersTable({
  orders,
  steadfastReady,
  canDelete,
}: {
  orders: OrderRow[];
  steadfastReady: boolean;
  canDelete: boolean;
}) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [bulkStatus, setBulkStatus] = useState<OrderStatusValue>("CONFIRMED");
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<string | null>(null);

  // Drop selections for orders no longer on the page (after delete or filter)
  const ids = orders.map((o) => o.id);
  const selectedIds = [...selected].filter((id) => ids.includes(id));
  const allSelected = orders.length > 0 && selectedIds.length === orders.length;

  const toggle = (id: number) =>
    setSelected((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  const toggleAll = () => setSelected(allSelected ? new Set() : new Set(ids));

  const run = (name: string, fn: () => Promise<ActionResult>, clearAfter = false) => {
    setRunning(name);
    startTransition(async () => {
      try {
        const result = await fn();
        showResult(result);
        if (clearAfter && result.ok) setSelected(new Set());
      } catch {
        toast.error("কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      } finally {
        setRunning(null);
      }
    });
  };

  const spinner = (name: string) => (pending && running === name ? <Loader2 className="animate-spin" /> : null);

  if (orders.length === 0) {
    return <Card className="p-12 text-center text-sm text-muted-foreground">কোনো অর্ডার পাওয়া যায়নি।</Card>;
  }

  return (
    <>
      {/* Desktop table */}
      <Card className="hidden overflow-x-auto md:block">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <tr>
              <th className="w-10 p-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label="Select all"
                  className="size-4 accent-[var(--ocean)]"
                />
              </th>
              <th className="p-3">Order</th>
              <th className="p-3">Customer</th>
              <th className="p-3">Total</th>
              <th className="p-3">Status</th>
              <th className="p-3">Courier</th>
              <th className="p-3">Date</th>
            </tr>
          </thead>
          <tbody className="divide-y">
            {orders.map((o) => (
              <tr key={o.id} className={cn("hover:bg-muted/40", selected.has(o.id) && "bg-secondary/60")}>
                <td className="p-3">
                  <input
                    type="checkbox"
                    checked={selected.has(o.id)}
                    onChange={() => toggle(o.id)}
                    aria-label={`Select ${o.orderNumber}`}
                    className="size-4 accent-[var(--ocean)]"
                  />
                </td>
                <td className="p-3">
                  <Link href={`/admin/orders/${o.id}`} className="font-bold text-ocean hover:underline">
                    {o.orderNumber}
                  </Link>
                  <p className="text-xs text-muted-foreground">
                    {o.itemCount} item{o.source !== "WEBSITE" && <> · {SOURCE_LABEL[o.source]}</>}
                  </p>
                </td>
                <td className="p-3">
                  <p className="font-semibold">{o.customerName}</p>
                  <p className="text-xs text-muted-foreground">
                    {o.phone} · {o.location}
                  </p>
                </td>
                <td className="p-3 font-bold">{formatPrice(o.total)}</td>
                <td className="p-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="p-3">
                  <CourierCell o={o} />
                </td>
                <td className="p-3 text-xs whitespace-nowrap text-muted-foreground">{formatDateTime(o.createdAt)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Mobile cards */}
      <div className="space-y-3 md:hidden">
        <label className="flex items-center gap-2 px-1 text-sm font-semibold">
          <input type="checkbox" checked={allSelected} onChange={toggleAll} className="size-4 accent-[var(--ocean)]" />{" "}
          Select all
        </label>
        {orders.map((o) => (
          <Card key={o.id} className={cn("p-4", selected.has(o.id) && "border-ocean bg-secondary/40")}>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={selected.has(o.id)}
                onChange={() => toggle(o.id)}
                aria-label={`Select ${o.orderNumber}`}
                className="mt-1 size-4 accent-[var(--ocean)]"
              />
              <div className="min-w-0 flex-1">
                <div className="flex items-center justify-between gap-2">
                  <Link href={`/admin/orders/${o.id}`} className="font-bold text-ocean">
                    {o.orderNumber}
                  </Link>
                  <StatusBadge status={o.status} />
                </div>
                <p className="mt-1 text-sm font-semibold">
                  {o.customerName} · {o.phone}
                </p>
                <p className="text-xs text-muted-foreground">
                  {o.location} · {formatDateTime(o.createdAt)}
                </p>
                <div className="mt-2 flex items-end justify-between">
                  <CourierCell o={o} />
                  <span className="font-bold">{formatPrice(o.total)}</span>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Bulk action bar */}
      {selectedIds.length > 0 && (
        <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 shadow-[0_-8px_24px_rgb(0_0_0/0.08)] backdrop-blur lg:left-60">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 p-3 md:px-6">
            <span className="flex items-center gap-2 text-sm font-bold">
              <button
                type="button"
                onClick={() => setSelected(new Set())}
                aria-label="Clear selection"
                className="rounded-sm p-1 hover:bg-muted"
              >
                <X className="size-4" />
              </button>
              {selectedIds.length} selected
            </span>
            <div className="flex items-center gap-1">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value as OrderStatusValue)}
                className={cn(inputClass, "w-36")}
                aria-label="New status"
              >
                {ORDER_STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {STATUS_LABEL[s]}
                  </option>
                ))}
              </select>
              <Button
                size="sm"
                variant="outline"
                className="h-9"
                disabled={pending}
                onClick={() => run("status", () => setOrdersStatus(selectedIds, bulkStatus))}
              >
                {spinner("status")} Update status
              </Button>
            </div>
            <Button
              size="sm"
              className="h-9"
              disabled={pending || !steadfastReady}
              title={steadfastReady ? undefined : "Set STEADFAST_API_KEY and STEADFAST_SECRET_KEY first"}
              onClick={() => run("steadfast", () => sendToSteadfast(selectedIds))}
            >
              {spinner("steadfast") ?? <Send />} Send to Steadfast
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-9"
              disabled={pending || !steadfastReady}
              onClick={() => run("sync", () => syncCourierStatus(selectedIds))}
            >
              {spinner("sync") ?? <RefreshCw />} Sync courier status
            </Button>
            <a
              href={`/admin/orders/print?ids=${selectedIds.join(",")}`}
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium hover:bg-muted"
            >
              <Printer className="size-4" /> Print invoices
            </a>
            <a
              href={`/admin/orders/export?ids=${selectedIds.join(",")}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium hover:bg-muted"
            >
              <Download className="size-4" /> Export CSV
            </a>
            {canDelete && (
              <div className="ml-auto">
                <ConfirmButton
                  title={`${selectedIds.length} টি অর্ডার ডিলিট করবেন?`}
                  description="ডিলিট করা অর্ডার আর ফেরত আনা যাবে না।"
                  onConfirm={() => run("delete", () => deleteOrders(selectedIds), true)}
                  disabled={pending}
                >
                  {spinner("delete") ?? <Trash2 />} Delete
                </ConfirmButton>
              </div>
            )}
          </div>
        </div>
      )}
      {selectedIds.length > 0 && <div className="h-20" aria-hidden="true" />}
    </>
  );
}
