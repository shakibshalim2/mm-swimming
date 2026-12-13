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
import type { Risk } from "@/lib/risk";
import { ConfirmButton } from "./confirm-button";
import { OrderRowActions } from "./order-row-actions";
import { useT } from "./prefs";
import { RiskBadge } from "./risk-badge";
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
  consignmentId: string | null;
  address: string;
  /** First item name (+ "and N more") */
  items: string;
  risk: Risk;
  paymentMethod: string;
  bkashTrxId: string | null;
  paymentStatus: string;
  paidAmount: number;
};

export function showResult(result: ActionResult) {
  const description = result.details?.length ? result.details.join("\n") : undefined;
  if (result.ok) toast.success(result.message, { description });
  else toast.error(result.message, { description, duration: 10000 });
}

function CourierCell({ o }: { o: OrderRow }) {
  const t = useT();
  if (o.consignmentId || o.trackingCode || o.courier) {
    return (
      <div className="space-y-0.5">
        <Pill tone="green">● {t("Sent", "পাঠানো")}{o.courier && o.courier !== "steadfast" ? ` · ${o.courier}` : ""}</Pill>
        {(o.consignmentId || o.trackingCode) && <p className="font-mono text-xs text-muted-foreground">{o.consignmentId ?? o.trackingCode}</p>}
      </div>
    );
  }
  if (o.courierError) {
    return (
      <span title={o.courierError}>
        <Pill tone="red">{t("Failed", "ব্যর্থ")}</Pill>
      </span>
    );
  }
  return <Pill tone="amber">{t("Not sent", "পাঠানো হয়নি")}</Pill>;
}

/** Status text reported by the courier, e.g. "in review", "delivered". */
function DeliveryCell({ o }: { o: OrderRow }) {
  if (!o.courierStatus) return <span className="text-xs text-muted-foreground">—</span>;
  const text = o.courierStatus.replaceAll("_", " ");
  const tone = /deliver/.test(text) && !/partial|cancel/.test(text) ? "green" : /cancel|return/.test(text) ? "red" : "neutral";
  return <Pill tone={tone}>{text}</Pill>;
}

/** How the customer pays and what has been received (Delivered COD counts as collected). */
function PaymentCell({ o }: { o: OrderRow }) {
  const t = useT();
  const collected = o.paymentStatus === "PAID" || (o.status === "DELIVERED" && o.paymentStatus !== "PARTIAL");
  const state =
    collected
      ? { text: t("Paid", "পরিশোধ"), cls: "font-semibold text-emerald-700" }
      : o.paymentStatus === "PARTIAL"
        ? { text: t(`Advance ${formatPrice(o.paidAmount)}`, `অগ্রিম ${formatPrice(o.paidAmount)}`), cls: "font-semibold text-sky-700" }
        : { text: t("COD due", "ডেলিভারিতে বাকি"), cls: "text-muted-foreground" };
  return (
    <div className="space-y-0.5" title={o.bkashTrxId ? `TrxID: ${o.bkashTrxId}` : undefined}>
      {o.paymentMethod === "BKASH" ? (
        <span className="inline-flex items-center rounded-full bg-[#e2136e]/10 px-2 py-0.5 text-xs font-semibold text-[#b0105a] ring-1 ring-[#e2136e]/25 ring-inset">bKash</span>
      ) : (
        <Pill>COD</Pill>
      )}
      <p className={cn("text-xs whitespace-nowrap", state.cls)}>{state.text}</p>
    </div>
  );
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
  const t = useT();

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
        toast.error(t("Something went wrong. Please try again.", "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।"));
      } finally {
        setRunning(null);
      }
    });
  };

  const spinner = (name: string) => (pending && running === name ? <Loader2 className="animate-spin" /> : null);

  if (orders.length === 0) {
    return <Card className="p-12 text-center text-sm text-muted-foreground">{t("No orders found.", "কোনো অর্ডার পাওয়া যায়নি।")}</Card>;
  }

  return (
    <>
      {/* Desktop table */}
      <Card className="relative hidden overflow-x-auto lg:block">
        <table className="w-full text-sm">
          <thead className="border-b bg-muted/50 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
            <tr>
              <th className="w-10 p-3">
                <input
                  type="checkbox"
                  checked={allSelected}
                  onChange={toggleAll}
                  aria-label={t("Select all", "সব বাছুন")}
                  className="size-4 accent-[var(--ocean)]"
                />
              </th>
              <th className="p-3">{t("Order", "অর্ডার")}</th>
              <th className="p-3">{t("Customer", "কাস্টমার")}</th>
              <th className="p-3">{t("Items", "প্রোডাক্ট")}</th>
              <th className="p-3">{t("Total", "মোট")}</th>
              <th className="p-3">{t("Payment", "পেমেন্ট")}</th>
              <th className="p-3">{t("Status", "স্ট্যাটাস")}</th>
              <th className="p-3">{t("Courier", "কুরিয়ার")}</th>
              <th className="p-3">{t("Risk", "রিস্ক")}</th>
              <th className="p-3">{t("Delivery", "ডেলিভারি")}</th>
              <th className="p-3">
                <span className="sr-only">{t("Actions", "কাজ")}</span>
              </th>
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
                    aria-label={t(`Select ${o.orderNumber}`, `${o.orderNumber} বাছুন`)}
                    className="size-4 accent-[var(--ocean)]"
                  />
                </td>
                <td className="p-3">
                  <Link href={`/admin/orders/${o.id}`} className="font-bold text-ocean hover:underline">
                    {o.orderNumber}
                  </Link>
                  <p className="text-xs whitespace-nowrap text-muted-foreground">{formatDateTime(o.createdAt)}</p>
                  {o.source !== "WEBSITE" && <p className="text-xs text-muted-foreground">{SOURCE_LABEL[o.source]}</p>}
                </td>
                <td className="max-w-48 p-3">
                  <p className="truncate font-semibold">{o.customerName}</p>
                  <p className="text-xs text-muted-foreground">{o.phone}</p>
                  <p className="truncate text-xs text-muted-foreground">{o.location}</p>
                </td>
                <td className="max-w-44 p-3">
                  <p className="line-clamp-2 text-xs">{o.items}</p>
                </td>
                <td className="p-3 font-bold whitespace-nowrap">{formatPrice(o.total)}</td>
                <td className="p-3">
                  <PaymentCell o={o} />
                </td>
                <td className="p-3">
                  <StatusBadge status={o.status} />
                </td>
                <td className="p-3">
                  <CourierCell o={o} />
                </td>
                <td className="p-3">
                  <RiskBadge risk={o.risk} />
                </td>
                <td className="p-3">
                  <DeliveryCell o={o} />
                </td>
                <td className="p-3">
                  <OrderRowActions
                    o={o}
                    steadfastReady={steadfastReady}
                    busy={pending && running === `row-${o.id}`}
                    onSend={() => run(`row-${o.id}`, () => sendToSteadfast([o.id]))}
                    onSync={() => run(`row-${o.id}`, () => syncCourierStatus([o.id]))}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </Card>

      {/* Mobile cards */}
      <div className="space-y-3 lg:hidden">
        <label className="flex items-center gap-2 px-1 text-sm font-semibold">
          <input type="checkbox" checked={allSelected} onChange={toggleAll} className="size-4 accent-[var(--ocean)]" />{" "}
          {t("Select all", "সব বাছুন")}
        </label>
        {orders.map((o) => (
          <Card key={o.id} className={cn("p-4", selected.has(o.id) && "border-ocean bg-secondary/40")}>
            <div className="flex items-start gap-3">
              <input
                type="checkbox"
                checked={selected.has(o.id)}
                onChange={() => toggle(o.id)}
                aria-label={t(`Select ${o.orderNumber}`, `${o.orderNumber} বাছুন`)}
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
                <p className="mt-1 line-clamp-1 text-xs text-foreground/80">{o.items}</p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <PaymentCell o={o} />
                  <RiskBadge risk={o.risk} />
                  <CourierCell o={o} />
                  <DeliveryCell o={o} />
                </div>
                <div className="mt-3 flex items-center justify-between gap-2 border-t pt-3">
                  <OrderRowActions
                    o={o}
                    steadfastReady={steadfastReady}
                    busy={pending && running === `row-${o.id}`}
                    onSend={() => run(`row-${o.id}`, () => sendToSteadfast([o.id]))}
                    onSync={() => run(`row-${o.id}`, () => syncCourierStatus([o.id]))}
                  />
                  <span className="font-bold">{formatPrice(o.total)}</span>
                </div>
              </div>
            </div>
          </Card>
        ))}
      </div>

      {/* Bulk action bar */}
      {selectedIds.length > 0 && (
        <div className="fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-40 border-t bg-card/95 shadow-[0_-8px_24px_rgb(0_0_0/0.08)] backdrop-blur lg:bottom-0 lg:left-64 xl:left-72">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 p-3 md:px-6">
            <span className="flex items-center gap-2 text-sm font-bold">
              <button
                type="button"
                onClick={() => setSelected(new Set())}
                aria-label={t("Clear selection", "বাছাই মুছুন")}
                className="rounded-sm p-1 hover:bg-muted"
              >
                <X className="size-4" />
              </button>
              {t(`${selectedIds.length} selected`, `${selectedIds.length}টি বাছাই`)}
            </span>
            <div className="flex items-center gap-1">
              <select
                value={bulkStatus}
                onChange={(e) => setBulkStatus(e.target.value as OrderStatusValue)}
                className={cn(inputClass, "w-36")}
                aria-label={t("New status", "নতুন স্ট্যাটাস")}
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
                {spinner("status")} {t("Update status", "স্ট্যাটাস বদলান")}
              </Button>
            </div>
            <Button
              size="sm"
              className="h-9"
              disabled={pending || !steadfastReady}
              title={steadfastReady ? undefined : t("Add the Steadfast key in Admin → Integrations first", "আগে Admin → Integrations-এ Steadfast key দিন")}
              onClick={() => run("steadfast", () => sendToSteadfast(selectedIds))}
            >
              {spinner("steadfast") ?? <Send />} {t("Send to Steadfast", "Steadfast-এ পাঠান")}
            </Button>
            <Button
              size="sm"
              variant="outline"
              className="h-9"
              disabled={pending || !steadfastReady}
              onClick={() => run("sync", () => syncCourierStatus(selectedIds))}
            >
              {spinner("sync") ?? <RefreshCw />} {t("Check courier status", "কুরিয়ারের অবস্থা আনুন")}
            </Button>
            <a
              href={`/admin/orders/print?ids=${selectedIds.join(",")}`}
              target="_blank"
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium hover:bg-muted"
            >
              <Printer className="size-4" /> {t("Print invoices", "ইনভয়েস প্রিন্ট")}
            </a>
            <a
              href={`/admin/orders/export?ids=${selectedIds.join(",")}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium hover:bg-muted"
            >
              <Download className="size-4" /> {t("Export CSV", "CSV নামান")}
            </a>
            {canDelete && (
              <div className="ml-auto">
                <ConfirmButton
                  title={t(`Delete ${selectedIds.length} orders?`, `${selectedIds.length} টি অর্ডার ডিলিট করবেন?`)}
                  description={t("Only Pending or Cancelled orders that are not with the courier and have no payment are deleted. This cannot be undone.", "শুধু Pending বা Cancelled, কুরিয়ারে না যাওয়া ও টাকা জমা না হওয়া অর্ডার মোছা হবে। আর ফেরত আনা যাবে না।")}
                  onConfirm={() => run("delete", () => deleteOrders(selectedIds), true)}
                  disabled={pending}
                >
                  {spinner("delete") ?? <Trash2 />} {t("Delete", "ডিলিট")}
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
