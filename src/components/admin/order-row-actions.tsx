"use client";

import Link from "next/link";
import { ClipboardCopy, Eye, Phone, Printer, RefreshCw, Truck } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import type { OrderRow } from "./orders-table";

const btn = "grid size-8 place-items-center rounded-lg transition-colors disabled:opacity-40";

/** Quick actions on one order: copy, call, courier, print, open. */
export function OrderRowActions({
  o,
  steadfastReady,
  busy,
  onSend,
  onSync,
}: {
  o: OrderRow;
  steadfastReady: boolean;
  busy: boolean;
  onSend: () => void;
  onSync: () => void;
}) {
  const copy = async () => {
    const text = `#${o.orderNumber}\n${o.customerName}\n${o.phone}\n${o.address}\n${o.items}\nমোট: ৳${o.total}`;
    try {
      await navigator.clipboard.writeText(text);
      toast.success("অর্ডারের তথ্য কপি হয়েছে");
    } catch {
      toast.error("কপি করা যায়নি");
    }
  };
  const sent = !!o.consignmentId;
  return (
    <div className="flex items-center gap-1">
      <button type="button" onClick={copy} className={cn(btn, "bg-sky-50 text-sky-700 hover:bg-sky-100")} title="তথ্য কপি" aria-label="Copy order details">
        <ClipboardCopy className="size-4" />
      </button>
      <a href={`tel:${o.phone}`} className={cn(btn, "bg-slate-100 text-slate-700 hover:bg-slate-200")} title="কল করুন" aria-label={`Call ${o.customerName}`}>
        <Phone className="size-4" />
      </a>
      {sent ? (
        <button type="button" onClick={onSync} disabled={busy || !steadfastReady} className={cn(btn, "bg-slate-100 text-slate-700 hover:bg-slate-200")} title="Steadfast স্ট্যাটাস আপডেট" aria-label="Refresh courier status">
          <RefreshCw className={cn("size-4", busy && "animate-spin")} />
        </button>
      ) : (
        <button
          type="button"
          onClick={onSend}
          disabled={busy || !steadfastReady || o.status === "CANCELLED"}
          className={cn(btn, "bg-amber-50 text-amber-700 hover:bg-amber-100")}
          title={steadfastReady ? "Steadfast-এ পাঠান" : "আগে Integrations-এ Steadfast key দিন"}
          aria-label="Send to Steadfast"
        >
          <Truck className="size-4" />
        </button>
      )}
      <a href={`/admin/orders/print?ids=${o.id}`} target="_blank" className={cn(btn, "bg-slate-100 text-slate-700 hover:bg-slate-200")} title="ইনভয়েস প্রিন্ট" aria-label="Print invoice">
        <Printer className="size-4" />
      </a>
      <Link href={`/admin/orders/${o.id}`} className={cn(btn, "bg-ocean/10 text-ocean hover:bg-ocean/20")} title="দেখুন ও এডিট" aria-label="Open order">
        <Eye className="size-4" />
      </Link>
    </div>
  );
}
