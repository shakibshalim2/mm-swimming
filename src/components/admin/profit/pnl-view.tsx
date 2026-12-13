import Link from "next/link";
import { CircleAlert, Coins, CreditCard, Megaphone, PackageOpen, TrendingDown, TrendingUp, Truck } from "lucide-react";
import type { Pnl } from "@/lib/profit";
import { makeT, type AdminLang } from "@/lib/admin-i18n";
import { cn } from "@/lib/utils";
import { numIn } from "../overview/meta";
import { Card, StatusBadge } from "../ui";

const tk = (n: number) => `৳ ${Math.round(n).toLocaleString("en-IN")}`;

/** The six money cards: income, cost, courier, gateway, ads, net profit. */
export function MoneyCards({ p, lang }: { p: Pnl; lang: AdminLang }) {
  const L = makeT(lang);
  const bn = numIn(lang);
  const t = p.totals;
  const cards = [
    { label: L("Collected (Delivered)", "আদায় (Delivered)"), value: tk(t.income), sub: L(`Sales ${tk(t.sales)} + delivery charge ${tk(t.delivery)}`, `বিক্রি ${tk(t.sales)} + ডেলিভারি চার্জ ${tk(t.delivery)}`), icon: Coins, tone: "bg-emerald-50 text-emerald-700" },
    { label: L("Buying cost", "কেনা দাম"), value: tk(t.cost), sub: p.missing.length ? L(`${bn(p.missing.length)} products have no buying price`, `${bn(p.missing.length)}টি প্রোডাক্টের কেনা দাম বসানো নেই`) : L("Cost of products in delivered orders", "Delivered অর্ডারের প্রোডাক্টের দাম"), icon: PackageOpen, tone: "bg-sky-50 text-sky-700", warn: p.missing.length > 0 },
    { label: L("Courier cost", "কুরিয়ার খরচ"), value: tk(t.courier), sub: L(`Delivery + COD fee ${tk(t.codFee)} + returns ${tk(t.returnFee)}`, `ডেলিভারি + COD ফি ${tk(t.codFee)} + রিটার্ন ${tk(t.returnFee)}`), icon: Truck, tone: "bg-amber-50 text-amber-700" },
    { label: L("Gateway fee", "Gateway ফি"), value: tk(t.gateway), sub: L(`At ${p.settings.gatewayPct}%`, `${p.settings.gatewayPct}% হারে`), icon: CreditCard, tone: "bg-violet-50 text-violet-700" },
    { label: L("Ad cost", "Ad খরচ"), value: tk(t.ads), sub: L("From Ad Spends for this period", "এই সময়ের Ad Spends থেকে"), icon: Megaphone, tone: "bg-rose-50 text-rose-700" },
    { label: L("Net profit", "নিট লাভ (Profit)"), value: tk(t.net), sub: L(`Total costs ${tk(t.spend)}`, `মোট খরচ ${tk(t.spend)}`), icon: t.net >= 0 ? TrendingUp : TrendingDown, tone: t.net >= 0 ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-700", net: true },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-3">
      {cards.map((c) => (
        <li key={c.label} className={cn("rounded-2xl bg-card p-4 ring-1 ring-border/70 md:p-5", c.net && "ring-2", c.net && (t.net >= 0 ? "ring-emerald-200" : "ring-rose-200"))}>
          <div className="flex items-start justify-between gap-2">
            <p className="text-sm font-semibold text-muted-foreground">{c.label}</p>
            <span className={cn("grid size-9 shrink-0 place-items-center rounded-xl", c.tone)}>
              <c.icon className="size-[18px]" />
            </span>
          </div>
          <p className={cn("font-display mt-2 text-2xl font-bold break-words md:text-3xl", c.net ? (t.net >= 0 ? "text-emerald-700" : "text-rose-600") : "text-ocean-deep")}>{c.value}</p>
          <p className={cn("mt-0.5 font-bangla text-xs md:text-sm", c.warn ? "font-semibold text-amber-700" : "text-muted-foreground")}>{c.sub}</p>
        </li>
      ))}
    </ul>
  );
}

export function CountCards({ p, lang }: { p: Pnl; lang: AdminLang }) {
  const L = makeT(lang);
  const bn = numIn(lang);
  const t = p.totals;
  const cards = [
    { label: L("Total orders", "মোট অর্ডার"), value: t.orders, sub: "" },
    { label: "Delivered", value: t.delivered, sub: "" },
    { label: L("In progress (not finished)", "চলমান (শেষ হয়নি)"), value: t.running, sub: t.running ? L(`Possible income ${tk(t.runningValue)}`, `সম্ভাব্য আয় ${tk(t.runningValue)}`) : "" },
    { label: L("Cancelled / returned", "বাতিল / ফেরত"), value: t.failed, sub: "" },
  ];
  return (
    <ul className="grid grid-cols-2 gap-3 md:gap-4 xl:grid-cols-4">
      {cards.map((c) => (
        <li key={c.label} className="rounded-2xl bg-card p-4 ring-1 ring-border/70 md:p-5">
          <p className="text-sm font-semibold text-muted-foreground">{c.label}</p>
          <p className="font-display mt-1 text-3xl font-bold text-ocean-deep">{bn(c.value)}{lang === "bn" ? " টি" : ""}</p>
          {c.sub && <p className="font-bangla text-xs text-muted-foreground md:text-sm">{c.sub}</p>}
        </li>
      ))}
    </ul>
  );
}

/** Products whose cost price is missing (profit looks higher than it is). */
export function MissingCost({ p, lang }: { p: Pnl; lang: AdminLang }) {
  const L = makeT(lang);
  const bn = numIn(lang);
  if (!p.missing.length) return null;
  return (
    <Card className="overflow-hidden ring-1 ring-amber-200">
      <div className="border-b bg-amber-50/70 px-4 py-4 md:px-5">
        <h2 className="flex items-center gap-2 text-lg font-bold text-amber-900">
          <CircleAlert className="size-5" /> {L("Buying price missing", "কেনা দাম বসানো বাকি")}
        </h2>
        <p className="mt-1 font-bangla text-sm text-amber-900/80">
          {L(
            "These products have no buying price, so their cost counts as zero and profit looks higher than it is. Edit each product and add it.",
            "এই প্রোডাক্টগুলোর কেনা দাম (Cost) বসানো নেই, তাই এগুলোর খরচ শূন্য ধরা হয়েছে এবং লাভ বেশি দেখাচ্ছে। প্রোডাক্ট এডিট করে বসিয়ে দিন।",
          )}
        </p>
      </div>
      <ul className="divide-y">
        {p.missing.slice(0, 30).map((m) => (
          <li key={m.name} className="flex items-center justify-between gap-3 px-4 py-2.5 text-sm md:px-5">
            {m.productId ? (
              <Link href={`/admin/products/${m.productId}`} className="min-w-0 truncate font-semibold text-ocean hover:underline">
                {m.name}
              </Link>
            ) : (
              <span className="min-w-0 truncate">{m.name}</span>
            )}
            <span className="shrink-0 font-semibold">{L(`in ${bn(m.orders)} orders`, `${bn(m.orders)} টি অর্ডারে`)}</span>
          </li>
        ))}
      </ul>
    </Card>
  );
}

const time = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", hour: "numeric", minute: "2-digit", timeZone: "Asia/Dhaka" });

/** Order-by-order breakdown (newest 150). */
export function OrderBreakdown({ p, lang }: { p: Pnl; lang: AdminLang }) {
  const L = makeT(lang);
  const bn = numIn(lang);
  const cols = "lg:grid-cols-[1fr_1.5fr_1fr_0.9fr_0.9fr_0.8fr_0.8fr_0.9fr]";
  return (
    <Card className="overflow-hidden">
      <div className="flex flex-col gap-1 border-b px-4 py-4 md:flex-row md:items-baseline md:justify-between md:px-5">
        <h2 className="text-lg font-bold text-ocean-deep">{L("Order by order", "অর্ডার ধরে হিসাব")}</h2>
        <p className="font-bangla text-sm text-muted-foreground">
          {L(
            `Courier = delivery charge + COD ${p.settings.codPct}% · Ad share = the day's ad cost ÷ the day's orders`,
            `কুরিয়ার = ডেলিভারি চার্জ + COD ${p.settings.codPct}% · Ad ভাগ = দিনের ad খরচ ÷ দিনের অর্ডার`,
          )}
        </p>
      </div>
      <div className={cn("hidden gap-3 border-b bg-muted/40 px-5 py-2 text-right text-xs font-semibold text-muted-foreground lg:grid", cols)}>
        <span className="text-left">{L("Order", "অর্ডার")}</span>
        <span className="text-left">{L("Customer", "কাস্টমার")}</span>
        <span className="text-left">{L("Status", "অবস্থা")}</span>
        <span>{L("Collected", "আদায়")}</span>
        <span>{L("Cost", "কেনা দাম")}</span>
        <span>{L("Courier", "কুরিয়ার")}</span>
        <span>{L("Ad share", "Ad ভাগ")}</span>
        <span>{L("Profit", "লাভ")}</span>
      </div>
      <ul className="divide-y">
        {p.rows.map((r) => (
          <li key={r.id} className={cn("grid grid-cols-2 gap-x-3 gap-y-1 px-4 py-3 text-sm lg:items-center lg:px-5 lg:text-right", cols)}>
            <span className="lg:text-left">
              <Link href={`/admin/orders/${r.id}`} className="font-bold text-ocean hover:underline">
                #{r.orderNumber}
              </Link>
              <span className="block text-xs text-muted-foreground">{time.format(r.createdAt)}</span>
            </span>
            <span className="text-right lg:text-left">
              <span className="block truncate font-semibold">{r.customerName}</span>
              <span className="block text-xs text-muted-foreground">{r.phone}</span>
            </span>
            <span className="col-span-2 lg:col-span-1 lg:text-left">
              <StatusBadge status={r.status} />
            </span>
            <Cell l={L("Collected", "আদায়")} v={r.pending ? `(${tk(r.pending)})` : tk(r.income)} muted={!!r.pending} />
            <Cell l={L("Cost", "কেনা দাম")} v={r.cost === null ? "—" : tk(r.cost)} warn={r.costMissing ? L("No buying price", "কেনা দাম নেই") : undefined} />
            <Cell l={L("Courier", "কুরিয়ার")} v={r.courier === null ? "—" : tk(r.courier)} />
            <Cell l={L("Ad share", "Ad ভাগ")} v={tk(r.adShare)} />
            <span className="col-span-2 flex justify-between lg:col-span-1 lg:block">
              <span className="text-xs text-muted-foreground lg:hidden">{L("Profit", "লাভ")}</span>
              <span className={cn("font-bold", r.profit === null ? "text-muted-foreground" : r.profit >= 0 ? "text-emerald-700" : "text-rose-600")}>
                {r.profit === null ? L("Waiting", "অপেক্ষায়") : tk(r.profit)}
              </span>
            </span>
          </li>
        ))}
      </ul>
      {p.rowCount > p.rows.length && (
        <p className="border-t bg-muted/40 px-4 py-3 font-bangla text-sm text-muted-foreground md:px-5">
          {L(
            `Showing the newest ${bn(p.rows.length)} of ${bn(p.rowCount)} orders. The cards above include all of them.`,
            `মোট ${bn(p.rowCount)}টি অর্ডারের মধ্যে নতুন ${bn(p.rows.length)}টি দেখানো হলো। উপরের কার্ডে সবগুলোই ধরা আছে।`,
          )}
        </p>
      )}
    </Card>
  );
}

/** warn: the reason shown on the warning icon */
function Cell({ l, v, muted, warn }: { l: string; v: string; muted?: boolean; warn?: string }) {
  return (
    <span className="flex justify-between gap-2 lg:block">
      <span className="text-xs text-muted-foreground lg:hidden">{l}</span>
      <span className={cn(muted && "text-muted-foreground", warn && "text-amber-700")}>
        {v}
        {warn && <CircleAlert className="ml-1 inline size-3.5" aria-label={warn} />}
      </span>
    </span>
  );
}
