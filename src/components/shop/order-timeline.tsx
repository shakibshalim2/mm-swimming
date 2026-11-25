import { Check, X } from "lucide-react";
import { cn } from "@/lib/utils";

export type OrderStatusKey = "PENDING" | "CONFIRMED" | "PROCESSING" | "SHIPPED" | "DELIVERED" | "RETURNED" | "CANCELLED";

const STEPS = [
  { key: "PENDING", label: "অর্ডার গ্রহণ" },
  { key: "CONFIRMED", label: "কনফার্মড" },
  { key: "PROCESSING", label: "প্যাকিং" },
  { key: "SHIPPED", label: "কুরিয়ারে পাঠানো" },
  { key: "DELIVERED", label: "ডেলিভারড" },
] as const;

export const STATUS_TEXT: Record<OrderStatusKey, string> = {
  PENDING: "আপনার অর্ডার পেয়েছি। শীঘ্রই আমাদের প্রতিনিধি কল করে কনফার্ম করবেন।",
  CONFIRMED: "অর্ডার কনফার্ম হয়েছে। প্যাকিং করে কুরিয়ারে পাঠানো হবে।",
  PROCESSING: "আপনার অর্ডার প্যাক করা হচ্ছে।",
  SHIPPED: "অর্ডার কুরিয়ারে দেওয়া হয়েছে। ডেলিভারি ম্যান আপনাকে কল করবেন।",
  DELIVERED: "অর্ডার ডেলিভারি হয়েছে। আমাদের সাথে থাকার জন্য ধন্যবাদ!",
  RETURNED: "অর্ডারটি ফেরত এসেছে। বিস্তারিত জানতে আমাদের কল করুন।",
  CANCELLED: "অর্ডারটি বাতিল করা হয়েছে। কোনো প্রশ্ন থাকলে আমাদের কল করুন।",
};

/** Order progress: received → confirmed → packing → courier → delivered. */
export function Timeline({ status }: { status: OrderStatusKey }) {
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
