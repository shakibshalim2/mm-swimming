"use client";

import { useState, useTransition } from "react";
import { Check, ExternalLink, Loader2, PackageSearch, Phone, X } from "lucide-react";
import { trackOrder, type TrackedOrder } from "@/app/(shop)/track-order/actions";
import { Button } from "@/components/ui/button";
import { site } from "@/config/site";
import { formatDateTime, formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

const fieldClass =
  "h-11 w-full rounded-md border border-input bg-white px-3 text-base outline-none transition sm:text-sm focus:border-ring focus:ring-3 focus:ring-ring/20";

const STEPS = [
  { key: "PENDING", label: "অর্ডার গ্রহণ" },
  { key: "CONFIRMED", label: "কনফার্মড" },
  { key: "PROCESSING", label: "প্যাকিং" },
  { key: "SHIPPED", label: "কুরিয়ারে পাঠানো" },
  { key: "DELIVERED", label: "ডেলিভারড" },
] as const;

const STATUS_TEXT: Record<TrackedOrder["status"], string> = {
  PENDING: "আপনার অর্ডার পেয়েছি। শীঘ্রই আমাদের প্রতিনিধি কল করে কনফার্ম করবেন।",
  CONFIRMED: "অর্ডার কনফার্ম হয়েছে। প্যাকিং করে কুরিয়ারে পাঠানো হবে।",
  PROCESSING: "আপনার অর্ডার প্যাক করা হচ্ছে।",
  SHIPPED: "অর্ডার কুরিয়ারে দেওয়া হয়েছে। ডেলিভারি ম্যান আপনাকে কল করবেন।",
  DELIVERED: "অর্ডার ডেলিভারি হয়েছে। আমাদের সাথে থাকার জন্য ধন্যবাদ!",
  RETURNED: "অর্ডারটি ফেরত এসেছে। বিস্তারিত জানতে আমাদের কল করুন।",
  CANCELLED: "অর্ডারটি বাতিল করা হয়েছে। কোনো প্রশ্ন থাকলে আমাদের কল করুন।",
};

function Timeline({ status }: { status: TrackedOrder["status"] }) {
  if (status === "RETURNED" || status === "CANCELLED") {
    return (
      <p className="flex items-center gap-2 rounded-md bg-rose-50 p-3 font-bangla font-semibold text-rose-700">
        <X className="size-5" /> {status === "RETURNED" ? "রিটার্ন হয়েছে" : "বাতিল"}
      </p>
    );
  }
  const current = STEPS.findIndex((s) => s.key === status);
  return (
    <ol className="grid grid-cols-5 gap-1">
      {STEPS.map((s, i) => {
        const done = i <= current;
        return (
          <li key={s.key} className="flex flex-col items-center text-center">
            <div className="flex w-full items-center">
              <span className={cn("h-1 flex-1", i === 0 ? "bg-transparent" : i <= current ? "bg-ocean" : "bg-border")} />
              <span
                className={cn(
                  "grid size-8 shrink-0 place-items-center rounded-full border-2",
                  done ? "border-ocean bg-ocean text-white" : "border-border bg-white text-muted-foreground",
                  i === current && "ring-4 ring-ocean/20",
                )}
              >
                {done ? <Check className="size-4" /> : <span className="text-xs font-bold">{i + 1}</span>}
              </span>
              <span className={cn("h-1 flex-1", i === STEPS.length - 1 ? "bg-transparent" : i < current ? "bg-ocean" : "bg-border")} />
            </div>
            <span className={cn("mt-2 font-bangla text-[11px] leading-tight sm:text-xs", done ? "font-semibold text-ocean-deep" : "text-muted-foreground")}>
              {s.label}
            </span>
          </li>
        );
      })}
    </ol>
  );
}

export function TrackOrderForm() {
  const [orderNumber, setOrderNumber] = useState("");
  const [phone, setPhone] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [order, setOrder] = useState<TrackedOrder | null>(null);
  const [pending, startTransition] = useTransition();

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    if (!orderNumber.trim() || !phone.trim()) {
      setError("অর্ডার নম্বর ও মোবাইল নম্বর দুটোই দিন");
      return;
    }
    startTransition(async () => {
      try {
        const result = await trackOrder({ orderNumber, phone });
        if (result.ok) setOrder(result.order);
        else {
          setOrder(null);
          setError(result.error);
        }
      } catch {
        setError("এখন দেখা যাচ্ছে না। একটু পরে আবার চেষ্টা করুন।");
      }
    });
  };

  return (
    <div className="space-y-6">
      <form onSubmit={submit} noValidate className="rounded-lg border bg-card p-5 md:p-6">
        <div className="grid gap-4 font-bangla sm:grid-cols-[1fr_1fr_auto] sm:items-end">
          <div>
            <label htmlFor="t-order" className="mb-1.5 block text-sm font-semibold">অর্ডার নম্বর</label>
            <input id="t-order" maxLength={20} placeholder="MM261123-1234" autoCapitalize="characters" value={orderNumber} onChange={(e) => setOrderNumber(e.target.value)} className={cn(fieldClass, "font-mono uppercase")} />
          </div>
          <div>
            <label htmlFor="t-phone" className="mb-1.5 block text-sm font-semibold">মোবাইল নম্বর</label>
            <input id="t-phone" type="tel" inputMode="tel" maxLength={30} placeholder="01XXXXXXXXX" value={phone} onChange={(e) => setPhone(e.target.value)} className={fieldClass} />
          </div>
          <Button type="submit" size="lg" className="h-11 font-bold" disabled={pending}>
            {pending ? <Loader2 className="animate-spin" /> : <PackageSearch />} দেখুন
          </Button>
        </div>
        {error && <p role="alert" className="mt-4 rounded-md bg-destructive/10 p-3 font-bangla text-sm font-semibold text-destructive">{error}</p>}
      </form>

      {order && (
        <section aria-live="polite" className="space-y-5 rounded-lg border bg-card p-5 md:p-6">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <h2 className="text-lg font-extrabold text-ocean-deep">Order {order.orderNumber}</h2>
            <span className="text-sm text-muted-foreground">{formatDateTime(order.createdAt)}</span>
          </div>
          <Timeline status={order.status} />
          <p className="rounded-md bg-secondary/60 p-3 font-bangla text-sm">{STATUS_TEXT[order.status]}</p>
          {(order.trackingCode || order.courierMessage) && (
            <div className="rounded-md border p-3 text-sm">
              {order.courierMessage && <p className="font-bangla">{order.courierMessage}</p>}
              {order.trackingCode && (
                <p className="mt-1">
                  Tracking code: <span className="font-mono font-bold">{order.trackingCode}</span>
                  {order.trackingUrl && (
                    <a href={order.trackingUrl} target="_blank" rel="noopener noreferrer" className="ml-2 inline-flex items-center gap-1 font-semibold text-ocean hover:underline">
                      Courier-এ দেখুন <ExternalLink className="size-3.5" />
                    </a>
                  )}
                </p>
              )}
            </div>
          )}
          <ul className="divide-y rounded-md border text-sm">
            {order.items.map((i, idx) => (
              <li key={idx} className="flex justify-between gap-3 p-3">
                <span>
                  {i.name}
                  {i.variant && <span className="text-muted-foreground"> · {i.variant}</span>}
                  <span className="text-muted-foreground"> × {i.quantity}</span>
                </span>
                <span className="font-semibold whitespace-nowrap">{formatPrice(i.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <dl className="space-y-1 text-sm">
            <div className="flex justify-between"><dt>Subtotal</dt><dd>{formatPrice(order.subtotal)}</dd></div>
            {order.discount > 0 && <div className="flex justify-between text-emerald-700"><dt>Discount</dt><dd>−{formatPrice(order.discount)}</dd></div>}
            <div className="flex justify-between"><dt>Delivery</dt><dd>{formatPrice(order.deliveryFee)}</dd></div>
            <div className="flex justify-between border-t pt-2 text-base font-extrabold"><dt>Total (Cash on Delivery)</dt><dd>{formatPrice(order.total)}</dd></div>
          </dl>
          <a href={site.phoneHref} className="inline-flex items-center gap-2 font-bangla text-sm font-semibold text-ocean hover:underline">
            <Phone className="size-4" /> কোনো প্রশ্ন? কল করুন {site.phone}
          </a>
        </section>
      )}
    </div>
  );
}
