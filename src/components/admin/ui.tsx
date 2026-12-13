import type { ReactNode } from "react";
import { PageGuide } from "@/components/admin/page-guide";
import { cn } from "@/lib/utils";

export const ORDER_STATUSES = [
  "PENDING",
  "CONFIRMED",
  "PROCESSING",
  "SHIPPED",
  "DELIVERED",
  "RETURNED",
  "CANCELLED",
] as const;

export type OrderStatusValue = (typeof ORDER_STATUSES)[number];

export const STATUS_LABEL: Record<OrderStatusValue, string> = {
  PENDING: "Pending",
  CONFIRMED: "Confirmed",
  PROCESSING: "Processing",
  SHIPPED: "Shipped",
  DELIVERED: "Delivered",
  RETURNED: "Returned",
  CANCELLED: "Cancelled",
};

const STATUS_STYLE: Record<OrderStatusValue, string> = {
  PENDING: "bg-amber-100 text-amber-800 ring-amber-200",
  CONFIRMED: "bg-sky-100 text-sky-800 ring-sky-200",
  PROCESSING: "bg-indigo-100 text-indigo-800 ring-indigo-200",
  SHIPPED: "bg-violet-100 text-violet-800 ring-violet-200",
  DELIVERED: "bg-emerald-100 text-emerald-800 ring-emerald-200",
  RETURNED: "bg-orange-100 text-orange-800 ring-orange-200",
  CANCELLED: "bg-rose-100 text-rose-800 ring-rose-200",
};

export function StatusBadge({ status }: { status: OrderStatusValue }) {
  return (
    <span className={cn("inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset", STATUS_STYLE[status])}>
      {STATUS_LABEL[status]}
    </span>
  );
}

export function Pill({ children, tone = "neutral" }: { children: ReactNode; tone?: "neutral" | "green" | "red" | "blue" | "amber" }) {
  const tones = {
    neutral: "bg-muted text-muted-foreground ring-border",
    green: "bg-emerald-50 text-emerald-700 ring-emerald-200",
    red: "bg-rose-50 text-rose-700 ring-rose-200",
    blue: "bg-sky-50 text-sky-700 ring-sky-200",
    amber: "bg-amber-50 text-amber-700 ring-amber-200",
  };
  return (
    <span className={cn("inline-flex items-center rounded-full px-2 py-0.5 text-xs font-semibold ring-1 ring-inset", tones[tone])}>
      {children}
    </span>
  );
}

/** Page title + optional actions, then the page's "how to use" guide (guide={false} leaves it out). */
export function PageHeader({ title, description, actions, guide = true }: { title: string; description?: string; actions?: ReactNode; guide?: boolean }) {
  return (
    <>
      <div className="mb-4 flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <h1 className="font-display text-2xl font-bold text-ocean-deep lg:text-3xl">{title}</h1>
          {description && <p className="mt-0.5 font-bangla text-sm text-muted-foreground lg:text-base">{description}</p>}
        </div>
        {actions && <div className="flex flex-wrap items-center gap-2">{actions}</div>}
      </div>
      {guide ? <PageGuide /> : <div className="mb-2" />}
    </>
  );
}

export function Card({ className, children }: { className?: string; children: ReactNode }) {
  return <div className={cn("rounded-2xl border border-border/70 bg-card shadow-[0_1px_2px_rgb(10_53_84/0.04),0_8px_24px_-16px_rgb(10_53_84/0.18)]", className)}>{children}</div>;
}

export const inputClass =
  "h-10 w-full rounded-md border border-input bg-white px-3 text-base outline-none sm:h-9 sm:text-sm transition focus:border-ring focus:ring-3 focus:ring-ring/20 disabled:bg-muted";

export const labelClass = "mb-1 block text-sm font-semibold text-foreground/75";

export const ORDER_SOURCES = ["WEBSITE", "PHONE", "WHATSAPP", "FACEBOOK", "OTHER"] as const;
export type OrderSourceValue = (typeof ORDER_SOURCES)[number];

export const SOURCE_LABEL: Record<OrderSourceValue, string> = {
  WEBSITE: "Website",
  PHONE: "Phone call",
  WHATSAPP: "WhatsApp",
  FACEBOOK: "Facebook",
  OTHER: "Other",
};
