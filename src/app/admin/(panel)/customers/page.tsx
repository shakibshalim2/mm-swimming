import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { Card, PageHeader, Pill, inputClass } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime, formatPrice, toEnglishDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Customers" };

const PAGE_SIZE = 30;
const SORTS = { recent: "Recent", orders: "Most orders", spent: "Most spent" } as const;
type Sort = keyof typeof SORTS;

function one(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
}

/** Customers are grouped by phone number across all orders. */
export default async function CustomersPage(props: PageProps<"/admin/customers">) {
  await requirePermissionPage("customers");
  const sp = await props.searchParams;
  const q = one(sp.q)?.slice(0, 100);
  const sortParam = one(sp.sort);
  const sort: Sort = sortParam && sortParam in SORTS ? (sortParam as Sort) : "recent";
  const requestedPage = Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1);

  const digits = q ? toEnglishDigits(q).replace(/[^0-9]/g, "") : "";
  const where: Prisma.OrderWhereInput = q
    ? {
        OR: [
          ...(digits ? [{ phone: { contains: digits } }] : []),
          { customerName: { contains: q, mode: "insensitive" } },
        ],
      }
    : {};

  const allGroups = await prisma.order.groupBy({ by: ["phone"], where, _count: { _all: true } });
  const total = allGroups.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);

  // Only aggregate sort keys, so Prisma accepts it for a groupBy on phone
  type GroupSort = { _count?: { phone: "desc" }; _sum?: { total: "desc" }; _max?: { createdAt: "desc" } };
  const orderBy: GroupSort[] =
    sort === "orders"
      ? [{ _count: { phone: "desc" } }, { _max: { createdAt: "desc" } }]
      : sort === "spent"
        ? [{ _sum: { total: "desc" } }, { _max: { createdAt: "desc" } }]
        : [{ _max: { createdAt: "desc" } }];

  const groups = await prisma.order.groupBy({
    by: ["phone"],
    where,
    _count: { _all: true },
    _sum: { total: true },
    _max: { createdAt: true },
    orderBy,
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  const phones = groups.map((g) => g.phone);

  const [byStatus, latest] = await Promise.all([
    prisma.order.groupBy({ by: ["phone", "status"], where: { phone: { in: phones } }, _count: { _all: true }, _sum: { total: true } }),
    // Latest name / city per phone
    prisma.order.findMany({
      where: { phone: { in: phones } },
      orderBy: { createdAt: "desc" },
      distinct: ["phone"],
      select: { phone: true, customerName: true, cityName: true, zoneName: true },
    }),
  ]);

  const rows = groups.map((g) => {
    const statuses = byStatus.filter((s) => s.phone === g.phone);
    const countOf = (...st: string[]) => statuses.filter((s) => st.includes(s.status)).reduce((n, s) => n + s._count._all, 0);
    const info = latest.find((l) => l.phone === g.phone);
    return {
      phone: g.phone,
      name: info?.customerName ?? "",
      location: info ? `${info.zoneName}, ${info.cityName}` : "",
      orders: g._count._all,
      // Money actually received: delivered orders only
      spent: statuses.filter((s) => s.status === "DELIVERED").reduce((n, s) => n + (s._sum.total ?? 0), 0),
      delivered: countOf("DELIVERED"),
      failed: countOf("RETURNED", "CANCELLED"),
      lastOrder: g._max.createdAt,
    };
  });

  const href = (change: Record<string, string | number | undefined>) => {
    const params = new URLSearchParams();
    for (const [k, v] of Object.entries({ q, sort: sort === "recent" ? undefined : sort, page, ...change })) {
      if (v !== undefined && v !== "" && !(k === "page" && v === 1)) params.set(k, String(v));
    }
    const s = params.toString();
    return s ? `/admin/customers?${s}` : "/admin/customers";
  };

  return (
    <>
      <PageHeader title="Customers" description={`${total} জন কাস্টমার (ফোন নম্বর অনুযায়ী)`} />

      <Card className="mb-4 p-3">
        <Form action="/admin/customers" className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <input name="q" defaultValue={q} maxLength={100} placeholder="Phone or name…" aria-label="Search customers" className={cn(inputClass, "pl-9")} />
          </div>
          <select name="sort" defaultValue={sort} aria-label="Sort" className={cn(inputClass, "w-auto")}>
            {Object.entries(SORTS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
          <button className="h-9 rounded-md bg-ocean px-4 text-sm font-semibold text-white hover:bg-ocean-deep">Search</button>
          {q && <Link href="/admin/customers" className="text-sm font-semibold text-ocean hover:underline">Clear</Link>}
        </Form>
      </Card>

      {rows.length === 0 ? (
        <Card className="p-12 text-center text-sm text-muted-foreground">কোনো কাস্টমার পাওয়া যায়নি।</Card>
      ) : (
        <Card className="overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="border-b bg-muted/50 text-left text-xs font-semibold tracking-wide text-muted-foreground uppercase">
              <tr>
                <th className="p-3">Customer</th>
                <th className="p-3">Orders</th>
                <th className="p-3">Delivered value</th>
                <th className="p-3">Record</th>
                <th className="p-3">Last order</th>
              </tr>
            </thead>
            <tbody className="divide-y">
              {rows.map((r) => (
                <tr key={r.phone} className="hover:bg-muted/40">
                  <td className="p-3">
                    <Link href={`/admin/orders?q=${r.phone}`} className="font-semibold text-ocean hover:underline">{r.name}</Link>
                    <p className="text-xs text-muted-foreground">
                      <a href={`tel:${r.phone}`} className="hover:underline">{r.phone}</a> · {r.location}
                    </p>
                  </td>
                  <td className="p-3 font-bold">{r.orders}</td>
                  <td className="p-3 font-semibold whitespace-nowrap">{formatPrice(r.spent)}</td>
                  <td className="p-3">
                    <div className="flex flex-wrap gap-1">
                      {r.delivered > 0 && <Pill tone="green">✓ {r.delivered}</Pill>}
                      {r.failed > 0 && <Pill tone="red">✗ {r.failed}</Pill>}
                      {r.orders > 1 && r.failed === 0 && <Pill tone="blue">Repeat</Pill>}
                    </div>
                  </td>
                  <td className="p-3 text-xs whitespace-nowrap text-muted-foreground">{r.lastOrder ? formatDateTime(r.lastOrder) : "—"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </Card>
      )}

      {pageCount > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted-foreground">Page {page} of {pageCount}</span>
          <div className="flex gap-2">
            {page > 1 && <Link href={href({ page: page - 1 })} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">Previous</Link>}
            {page < pageCount && <Link href={href({ page: page + 1 })} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">Next</Link>}
          </div>
        </nav>
      )}
      <p className="mt-3 font-bangla text-xs text-muted-foreground">✓ = ডেলিভারড অর্ডার, ✗ = রিটার্ন/বাতিল। নাম ক্লিক করলে ওই কাস্টমারের সব অর্ডার দেখাবে।</p>
    </>
  );
}
