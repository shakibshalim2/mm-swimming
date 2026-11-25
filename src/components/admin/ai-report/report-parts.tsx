import Link from "next/link";
import { CircleAlert, Coins, Megaphone, Package, TrendingDown, TrendingUp, Clock3, CircleX } from "lucide-react";
import type { Alert, DayMetrics } from "@/lib/ai-report";
import { cn } from "@/lib/utils";
import { bn } from "../overview/meta";

const tk = (n: number) => `৳ ${Math.round(n).toLocaleString("en-IN")}`;

export function MetricCards({ m }: { m: DayMetrics }) {
  const cards = [
    { label: "বিক্রি (আদায়)", value: tk(m.income), sub: "Delivered অর্ডার থেকে", icon: Coins, tone: "bg-emerald-50 text-emerald-700" },
    {
      label: "লাভ",
      value: tk(m.profit),
      sub: m.missingCost ? `${bn(m.missingCost)}টি প্রোডাক্টের কেনা দাম নেই` : "আদায় − সব খরচ",
      icon: m.profit >= 0 ? TrendingUp : TrendingDown,
      tone: m.profit >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700",
      valueTone: m.profit >= 0 ? "text-emerald-700" : "text-rose-600",
      warn: m.missingCost > 0,
    },
    { label: "অর্ডার", value: `${bn(m.orders)} টি`, sub: `ডেলিভারি ${bn(m.delivered)} · চলমান ${bn(m.running)}`, icon: Package, tone: "bg-sky-50 text-sky-700" },
    { label: "বাতিল / ফেরত", value: `${m.failRate.toFixed(1)}%`, sub: `বাতিল ${bn(m.cancelled)} · ফেরত ${bn(m.returned)}`, icon: CircleX, tone: "bg-rose-50 text-rose-700" },
    { label: "Ad খরচ", value: tk(m.ads), sub: "Ad Spends থেকে", icon: Megaphone, tone: "bg-amber-50 text-amber-700" },
    { label: "চলমান অর্ডারের টাকা", value: tk(m.runningValue), sub: "ডেলিভারি হলে হিসাবে ঢুকবে", icon: Clock3, tone: "bg-violet-50 text-violet-700" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3">
      {cards.map((c) => (
        <li key={c.label} className="rounded-2xl bg-white p-4 ring-1 ring-border/70 md:p-5">
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-muted-foreground">{c.label}</p>
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", c.tone)}>
              <c.icon className="size-[18px]" />
            </span>
          </div>
          <p className={cn("font-display mt-2 text-2xl font-bold break-words md:text-3xl", c.valueTone ?? "text-ocean-deep")}>{c.value}</p>
          <p className={cn("mt-0.5 font-bangla text-xs md:text-sm", c.warn ? "font-semibold text-amber-700" : "text-muted-foreground")}>{c.sub}</p>
        </li>
      ))}
    </ul>
  );
}

export function Alerts({ alerts }: { alerts: Alert[] }) {
  return (
    <section className="rounded-2xl bg-white p-4 ring-1 ring-border/70 md:p-5" aria-labelledby="alerts-heading">
      <h2 id="alerts-heading" className="flex items-center gap-2 text-lg font-bold text-amber-800">
        <CircleAlert className="size-5" /> নজর দরকার
      </h2>
      {alerts.length === 0 ? (
        <p className="mt-2 font-bangla text-sm text-muted-foreground">এখন জরুরি কিছু নেই। সব ঠিক আছে।</p>
      ) : (
        <ul className="mt-3 space-y-3">
          {alerts.map((a) => (
            <li key={a.title} className={cn("rounded-xl border-l-4 p-3", a.tone === "red" ? "border-rose-500 bg-rose-50" : "border-amber-500 bg-amber-50")}>
              <p className="font-semibold">
                {a.title}
                <span className="font-normal text-muted-foreground">
                  {" "}
                  —{" "}
                  {a.orders.slice(0, 20).map((o, i) => (
                    <span key={o.id}>
                      {i > 0 && ", "}
                      <Link href={`/admin/orders/${o.id}`} className="text-ocean hover:underline">
                        #{o.orderNumber}
                      </Link>
                    </span>
                  ))}
                  {a.orders.length > 20 && ` +${a.orders.length - 20}`}
                </span>
              </p>
              <p className="mt-0.5 font-bangla text-sm text-muted-foreground">{a.hint}</p>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
