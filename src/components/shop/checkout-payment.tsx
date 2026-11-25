"use client";

import { Banknote, Copy, Smartphone } from "lucide-react";
import { toast } from "sonner";
import { formatPrice } from "@/lib/format";
import { cn } from "@/lib/utils";

export type PaymentChoice = { method: "COD" | "BKASH"; sender: string; trxId: string };

const field =
  "h-11 w-full rounded-md border border-input bg-white px-3 text-base outline-none transition sm:text-sm focus:border-ring focus:ring-3 focus:ring-ring/20";

/** Cash on delivery (always) and, when the shop switched it on, personal bKash Send Money. */
export function CheckoutPayment({
  value,
  onChange,
  bkashNumber,
  total,
}: {
  value: PaymentChoice;
  onChange: (v: PaymentChoice) => void;
  bkashNumber: string | null;
  total: number;
}) {
  const option = (method: PaymentChoice["method"], icon: React.ReactNode, title: string, text: string) => (
    <label
      className={cn(
        "flex cursor-pointer items-center gap-3 rounded-md border-2 p-4 transition-colors",
        value.method === method ? "border-ocean bg-secondary/50" : "border-border hover:border-ocean/40",
      )}
    >
      <input type="radio" name="payment" checked={value.method === method} onChange={() => onChange({ ...value, method })} className="size-4 accent-[var(--ocean)]" />
      {icon}
      <span>
        <span className="block font-bold">{title}</span>
        <span className="block font-bangla text-sm text-muted-foreground">{text}</span>
      </span>
    </label>
  );

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(bkashNumber ?? "");
      toast.success("bKash নম্বর কপি হয়েছে");
    } catch {
      toast.error("কপি করা যায়নি");
    }
  };

  return (
    <div className="space-y-3">
      {option("COD", <Banknote className="size-6 text-ocean" />, "Cash on Delivery", "পণ্য হাতে পেয়ে টাকা পরিশোধ করুন")}
      {bkashNumber && option("BKASH", <Smartphone className="size-6 text-[#e2136e]" />, "bKash (Send Money)", "এখনই bKash-এ টাকা পাঠিয়ে অর্ডার করুন")}

      {bkashNumber && value.method === "BKASH" && (
        <div className="space-y-3 rounded-md border border-[#e2136e]/30 bg-[#e2136e]/5 p-4">
          <ol className="list-decimal space-y-1 pl-5 font-bangla text-sm leading-relaxed">
            <li>
              bKash অ্যাপ থেকে <strong>Send Money</strong> করুন: <strong>{formatPrice(total)}</strong>
            </li>
            <li className="space-y-1">
              এই নম্বরে:{" "}
              <span className="inline-flex items-center gap-2 rounded bg-white px-2 py-0.5 font-mono font-bold">
                {bkashNumber}
                <button type="button" onClick={copy} className="text-[#e2136e]" aria-label="নম্বর কপি করুন">
                  <Copy className="size-4" />
                </button>
              </span>
            </li>
            <li>যে নম্বর থেকে পাঠিয়েছেন আর Transaction ID (TrxID) নিচে লিখুন।</li>
          </ol>
          <div className="grid gap-3 sm:grid-cols-2">
            <label className="block text-sm font-semibold">
              যে bKash নম্বর থেকে পাঠিয়েছেন *
              <input
                value={value.sender}
                onChange={(e) => onChange({ ...value, sender: e.target.value })}
                type="tel"
                inputMode="tel"
                maxLength={20}
                placeholder="01XXXXXXXXX"
                className={cn(field, "mt-1.5")}
              />
            </label>
            <label className="block text-sm font-semibold">
              Transaction ID (TrxID) *
              <input
                value={value.trxId}
                onChange={(e) => onChange({ ...value, trxId: e.target.value.toUpperCase() })}
                maxLength={12}
                placeholder="যেমন 9BG4R7KQ2T"
                className={cn(field, "mt-1.5 font-mono uppercase")}
              />
            </label>
          </div>
          <p className="font-bangla text-xs font-semibold text-[#b0105a]">আমরা কখনো আপনার bKash PIN বা OTP চাই না। কেউ চাইলে দেবেন না।</p>
        </div>
      )}
    </div>
  );
}
