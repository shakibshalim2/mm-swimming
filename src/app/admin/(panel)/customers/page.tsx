import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Phone, Search } from "lucide-react";
import { RiskBadge } from "@/components/admin/risk-badge";
import { Card, PageHeader, inputClass } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { listCustomers } from "@/lib/customers";
import { formatDateTime, formatPrice } from "@/lib/format";
import { RISK_LEVELS, RISK_META, type RiskLevel } from "@/lib/risk";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };

const PAGE_SIZE = 30;
const SORTS = { recent: "নতুন আগে", orders: "বেশি অর্ডার", spent: "বেশি কেনা", risk: "বেশি রিস্ক" } as const;
type Sort = keyof typeof SORTS;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;

/** Customers grouped by phone number, with a trust/risk score from their own order history. */
export default async function CustomersPage(props: PageProps<"/admin/customers">) {
  await requirePermissionPage("customers");
  const sp = await props.searchParams;
  const q = one(sp.q)?.slice(0, 100);
  const sort: Sort = (one(sp.sort) ?? "recent") in SORTS ? (one(sp.sort) as Sort) ?? "recent" : "recent";
  const riskParam = one(sp.risk) as RiskLevel | undefined;
  const risk = riskParam && RISK_LEVELS.includes(riskParam) ? riskParam : undefined;

  const all = await listCustomers(q);
  const counts = Object.fromEntries(RISK_LEVELS.map((l) => [l, all.filter((c) => c.risk.level === l).length])) as Record<RiskLevel, number>;
  const filtered = (risk ? all.filter((c) => c.risk.level === risk) : all).sort((a, b) =>
    sort === "orders" ? b.orders - a.orders : sort === "spent" ? b.spent - a.spent : sort === "risk" ? (b.risk.score ?? -1) - (a.risk.score ?? -1) : (b.lastOrder?.getTime() ?? 0) - (a.lastOrder?.getTime() ?? 0),
  );
  const pageCount = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const page = Math.min(Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1), pageCount);
  const rows = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  const href = (change: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, sort: sort === "recent" ? undefined : sort, risk, page, ...change })) {
      if (v !== undefined && v !== "" && !(k === "page" && v === 1)) params.set(k, String(v));
    }
    const s = params.toString();
    return s ? `/admin/customers?${s}` : "/admin/customers";
  };

  return (
    <>
      <PageHeader title="Customers" description={`${all.length} জন কাস্টমার (ফোন নম্বর অনুযায়ী)। কে বিশ্বস্ত আর কে ঝুঁকিপূর্ণ, আগের অর্ডার দেখে হিসাব করা।`} />

      <ul className="mb-4 grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-5">
        {RISK_LEVELS.map((l) => {
          const m = RISK_META[l];
          const active = risk === l;
          return (
            <li key={l} className={l === "new" ? "col-span-2 sm:col-span-1" : undefined}>
              <Link
                href={href({ risk: active ? undefined : l, page: 1 })}
                aria-current={active ? "true" : undefined}
                className={cn("block h-full rounded-2xl bg-white p-4 ring-1 transition-colors", active ? "ring-2 ring-ocean" : "ring-border/70 hover:ring-ocean/40")}
              >
                <p className="flex items-center gap-2 text-sm font-semibold text-muted-foreground">
                  <span className={cn("size-2.5 rounded-full", m.dot)} /> {m.label}
                </p>
                <p className="font-display mt-1 text-3xl font-bold text-ocean-deep">{counts[l]}</p>
                <p className="font-bangla text-xs text-muted-foreground">{m.range}</p>
              </Link>
            </li>
          );
        })}
      </ul>

      <div className="mb-4 rounded-2xl bg-white p-3 ring-1 ring-border/70">
        <Form action="/admin/customers" className="grid grid-cols-[1fr_auto] gap-2 sm:flex sm:items-center">
          {risk && <input type="hidden" name="risk" value={risk} />}
          <div className="relative sm:flex-1">
            <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <input name="q" defaultValue={q} maxLength={100} placeholder="ফোন নম্বর বা নাম…" aria-label="Search customers" className={cn(inputClass, "pl-9")} />
          </div>
          <select name="sort" defaultValue={sort} aria-label="Sort" className={cn(inputClass, "w-auto")}>
            {Object.entries(SORTS).map(([k, label]) => (
              <option key={k} value={k}>
                {label}
              </option>
            ))}
          </select>
          <button className="col-span-2 h-10 rounded-lg bg-ocean px-5 text-sm font-semibold text-white hover:bg-ocean-deep sm:h-9">খুঁজুন</button>
          {(q || risk) && (
            <Link href="/admin/customers" className="col-span-2 text-center text-sm font-semibold text-ocean hover:underline">
              ফিল্টার মুছুন
            </Link>
          )}
        </Form>
      </div>

      {rows.length === 0 ? (
        <Card className="p-12 text-center font-bangla text-sm text-muted-foreground">কোনো কাস্টমার পাওয়া যায়নি।</Card>
      ) : (
        <Card className="overflow-hidden">
          <div className="hidden grid-cols-[2fr_1.3fr_repeat(4,0.7fr)_1fr_1.1fr] gap-3 border-b bg-muted/40 px-5 py-2.5 text-xs font-semibold text-muted-foreground lg:grid">
            <span>কাস্টমার</span>
            <span>রিস্ক</span>
            <span>অর্ডার</span>
            <span>ডেলিভারি</span>
            <span>বাতিল</span>
            <span>ফেরত</span>
            <span>কেনা (ডেলিভারি)</span>
            <span>শেষ অর্ডার</span>
          </div>
          <ul className="divide-y">
            {rows.map((r) => (
              <li key={r.phone} className="grid grid-cols-[auto_1fr] items-center gap-x-3 gap-y-2 px-4 py-3 text-sm lg:grid-cols-[2fr_1.3fr_repeat(4,0.7fr)_1fr_1.1fr] lg:px-5">
                <div className="col-span-2 flex items-center gap-3 lg:col-span-1">
                  <span className="grid size-10 shrink-0 place-items-center rounded-full bg-gradient-to-br from-ocean to-aqua font-bold text-white">{(r.name || "?").slice(0, 1).toUpperCase()}</span>
                  <div className="min-w-0 flex-1">
                    <Link href={`/admin/orders?q=${r.phone}`} className="block truncate font-semibold text-ocean-deep hover:text-ocean hover:underline">
                      {r.name}
                    </Link>
                    <p className="truncate text-xs text-muted-foreground">
                      {r.phone} · {r.location}
                    </p>
                  </div>
                  <a href={`tel:${r.phone}`} className="grid size-9 place-items-center rounded-lg bg-shallow text-ocean lg:hidden" aria-label={`Call ${r.name}`}>
                    <Phone className="size-4" />
                  </a>
                </div>
                <span className="col-span-2 lg:col-span-1">
                  <RiskBadge risk={r.risk} />
                </span>
                <dl className="col-span-2 grid grid-cols-4 gap-2 text-center lg:contents lg:text-left">
                  {[
                    ["অর্ডার", r.orders, ""],
                    ["ডেলিভারি", r.delivered, "text-emerald-700"],
                    ["বাতিল", r.cancelled, r.cancelled ? "text-rose-700" : ""],
                    ["ফেরত", r.returned, r.returned ? "text-orange-700" : ""],
                  ].map(([l, v, c]) => (
                    <div key={l as string} className="rounded-lg bg-muted/50 p-1.5 lg:bg-transparent lg:p-0">
                      <dt className="text-xs text-muted-foreground lg:sr-only">{l}</dt>
                      <dd className={cn("font-bold", c as string)}>{v}</dd>
                    </div>
                  ))}
                </dl>
                <span className="font-semibold whitespace-nowrap">{formatPrice(r.spent)}</span>
                <span className="text-right text-xs whitespace-nowrap text-muted-foreground lg:text-left">{r.lastOrder ? formatDateTime(r.lastOrder) : "—"}</span>
              </li>
            ))}
          </ul>
        </Card>
      )}

      {pageCount > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted-foreground">
            Page {page} of {pageCount}
          </span>
          <div className="flex gap-2">
            {page > 1 && <Link href={href({ page: page - 1 })} className="rounded-lg border bg-card px-3 py-1.5 font-semibold hover:border-ocean">আগের</Link>}
            {page < pageCount && <Link href={href({ page: page + 1 })} className="rounded-lg border bg-card px-3 py-1.5 font-semibold hover:border-ocean">পরের</Link>}
          </div>
        </nav>
      )}
      <details className="mt-4 rounded-2xl bg-white p-4 ring-1 ring-border/70">
        <summary className="cursor-pointer font-semibold text-ocean-deep">রিস্ক কীভাবে হিসাব হয়?</summary>
        <p className="mt-2 font-bangla text-sm leading-relaxed text-muted-foreground">
          শেষ হওয়া অর্ডার (ডেলিভারি + বাতিল + ফেরত) এর মধ্যে কত ভাগ বাতিল বা ফেরত হয়েছে, তা থেকে ০–১০০ স্কোর হয়। ফেরত ১.৫ গুণ ধরা হয়, কারণ তাতে কুরিয়ার খরচ দুবার যায়। ৩টির বেশি ডেলিভারি নেওয়া কাস্টমারের স্কোর ১০ কমে। যার কোনো অর্ডার এখনো শেষ হয়নি সে &ldquo;New Customer&rdquo;। High বা Very High রিস্ক কাস্টমারের অর্ডার পাঠানোর আগে ফোন করে নিশ্চিত হোন, প্রয়োজনে অগ্রিম ডেলিভারি চার্জ নিন।
        </p>
      </details>
    </>
  );
}
