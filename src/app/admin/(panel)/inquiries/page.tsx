import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Search } from "lucide-react";
import { NewQuoteForm } from "@/components/admin/quotes/new-quote-form";
import { QuoteList } from "@/components/admin/quotes/quote-list";
import { PageHeader, inputClass } from "@/components/admin/ui";
import { services, site } from "@/config/site";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime, isPast } from "@/lib/format";
import { hasPermission } from "@/lib/permissions";
import { QUOTE_STATUS_META, QUOTE_STATUSES, type QuoteStatus } from "@/lib/quote-status";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Quotations" };

const PAGE_SIZE = 50;
const one = (v: string | string[] | undefined) => (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
const day = new Intl.DateTimeFormat("en-CA", { timeZone: "Asia/Dhaka" });

/** Quotation / service requests: from the website's contact form or added by staff. */
export default async function QuotationsPage(props: PageProps<"/admin/inquiries">) {
  const [admin, lang] = await Promise.all([requirePermissionPage("inquiries"), getAdminLang()]);
  const t = makeT(lang);
  const sp = await props.searchParams;
  const raw = one(sp.status);
  // Default tab: the ones still open (new + under review)
  const status: QuoteStatus | "open" | "all" = raw === "all" ? "all" : QUOTE_STATUSES.includes(raw as QuoteStatus) ? (raw as QuoteStatus) : "open";
  const q = one(sp.q)?.slice(0, 100);
  const requestedPage = Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1);

  const where = {
    ...(status === "open" ? { status: { in: ["NEW", "CONTACTED"] as QuoteStatus[] } } : status === "all" ? {} : { status }),
    ...(q
      ? { OR: ["name", "phone", "company", "service", "location"].map((k) => ({ [k]: { contains: q, mode: "insensitive" as const } })) }
      : {}),
  };
  const [counts, total, won] = await Promise.all([
    prisma.inquiry.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.inquiry.count({ where }),
    prisma.inquiry.aggregate({ where: { status: "WON" }, _sum: { quoteAmount: true } }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const rows = await prisma.inquiry.findMany({ where, orderBy: { createdAt: "desc" }, skip: (page - 1) * PAGE_SIZE, take: PAGE_SIZE });
  const countOf = (s: QuoteStatus | "open" | "all") =>
    counts.filter((c) => s === "all" || (s === "open" ? c.status === "NEW" || c.status === "CONTACTED" : c.status === s)).reduce((n, c) => n + c._count._all, 0);
  const tabs: { key: QuoteStatus | "open" | "all"; label: string }[] = [
    { key: "open", label: t("Open", "চলমান") },
    ...QUOTE_STATUSES.map((s) => ({ key: s, label: QUOTE_STATUS_META[s].label[lang] })),
    { key: "all", label: t("All", "সব") },
  ];
  const href = (s: string, p?: number) => `/admin/inquiries?${new URLSearchParams({ status: s, ...(q ? { q } : {}), ...(p && p > 1 ? { page: String(p) } : {}) })}`;

  return (
    <>
      <PageHeader
        title={t("Quotations", "কোটেশন")}
        description={t(
          `Project and service requests. Won so far: ৳${(won._sum.quoteAmount ?? 0).toLocaleString("en-IN")}`,
          `প্রজেক্ট ও সার্ভিসের অনুরোধ। এ পর্যন্ত কাজ পাওয়া গেছে: ৳${(won._sum.quoteAmount ?? 0).toLocaleString("en-IN")}`,
        )}
      />
      <NewQuoteForm services={services.map((s) => s.title)} />
      <div className="mb-4 flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
        <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] lg:mx-0 lg:flex-wrap lg:px-0" aria-label={t("Status", "অবস্থা")}>
          {tabs.map((tab) => (
            <Link
              key={tab.key}
              href={href(tab.key)}
              aria-current={status === tab.key ? "page" : undefined}
              className={cn("shrink-0 rounded-full px-4 py-2 text-sm font-semibold", status === tab.key ? "bg-ocean text-white" : "bg-card ring-1 ring-border hover:ring-ocean/40")}
            >
              {tab.label} <span className="opacity-70">({countOf(tab.key)})</span>
            </Link>
          ))}
        </nav>
        <Form action="/admin/inquiries" className="relative lg:w-80">
          <input type="hidden" name="status" value={status} />
          <Search className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <input name="q" defaultValue={q} maxLength={100} placeholder={t("Name, phone, company, work…", "নাম, ফোন, প্রতিষ্ঠান, কাজ…")} aria-label={t("Search", "খুঁজুন")} className={cn(inputClass, "pl-9")} />
        </Form>
      </div>
      <QuoteList
        canDelete={hasPermission(admin, "delete")}
        company={site.shortName}
        rows={rows.map((i) => ({
          id: i.id,
          name: i.name,
          phone: i.phone,
          email: i.email ?? "",
          company: i.company ?? "",
          service: i.service ?? "",
          location: i.location ?? "",
          message: i.message,
          status: i.status,
          source: i.source,
          adminNote: i.adminNote ?? "",
          quoteAmount: i.quoteAmount,
          quoteValidUntil: i.quoteValidUntil ? day.format(i.quoteValidUntil) : "",
          quoteLink: i.quoteLink ?? "",
          createdAt: formatDateTime(i.createdAt),
          expired: isPast(i.quoteValidUntil) && i.status === "QUOTED",
        }))}
      />
      {pageCount > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted-foreground">{t(`Page ${page} of ${pageCount}`, `পেজ ${page} / ${pageCount}`)}</span>
          <div className="flex gap-2">
            {page > 1 && (
              <Link href={href(status, page - 1)} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">
                {t("Previous", "আগের")}
              </Link>
            )}
            {page < pageCount && (
              <Link href={href(status, page + 1)} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">
                {t("Next", "পরের")}
              </Link>
            )}
          </div>
        </nav>
      )}
    </>
  );
}
