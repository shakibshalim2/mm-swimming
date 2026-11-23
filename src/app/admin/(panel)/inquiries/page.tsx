import type { Metadata } from "next";
import Link from "next/link";
import type { InquiryStatus } from "@/generated/prisma/enums";
import { InquiriesList } from "@/components/admin/inquiries-list";
import { PageHeader } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Inquiries" };

const TABS: { value?: InquiryStatus; label: string }[] = [
  { value: "NEW", label: "New" },
  { value: "CONTACTED", label: "Contacted" },
  { value: "CLOSED", label: "Closed" },
  { label: "All" },
];
const PAGE_SIZE = 50;

export default async function InquiriesPage(props: PageProps<"/admin/inquiries">) {
  const admin = await requirePermissionPage("inquiries");
  const sp = await props.searchParams;
  const raw = Array.isArray(sp.status) ? sp.status[0] : sp.status;
  // Default tab: new inquiries; ?status=all shows everything
  const status = raw === "all" ? undefined : TABS.find((t) => t.value === raw)?.value ?? "NEW";
  const requestedPage = Math.max(1, Number.parseInt((Array.isArray(sp.page) ? sp.page[0] : sp.page) ?? "1", 10) || 1);

  const where = status ? { status } : {};
  const [counts, total] = await Promise.all([
    prisma.inquiry.groupBy({ by: ["status"], _count: { _all: true } }),
    prisma.inquiry.count({ where }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const inquiries = await prisma.inquiry.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });
  const countOf = (s?: InquiryStatus) =>
    counts.filter((c) => !s || c.status === s).reduce((n, c) => n + c._count._all, 0);
  const tabHref = (v?: InquiryStatus) => `/admin/inquiries?status=${v ?? "all"}`;

  return (
    <>
      <PageHeader title="Inquiries" description="Contact পেজ থেকে আসা সার্ভিস/কোটেশন রিকোয়েস্ট" />
      <div className="mb-4 flex w-max gap-1 rounded-lg border bg-card p-1">
        {TABS.map((t) => (
          <Link
            key={t.label}
            href={tabHref(t.value)}
            className={cn("rounded-md px-3 py-1.5 text-sm font-semibold", status === t.value ? "bg-ocean text-white" : "hover:bg-muted")}
          >
            {t.label} <span className="opacity-70">({countOf(t.value)})</span>
          </Link>
        ))}
      </div>
      <InquiriesList
        canDelete={hasPermission(admin, "delete")}
        inquiries={inquiries.map((i) => ({
          id: i.id,
          name: i.name,
          phone: i.phone,
          email: i.email,
          service: i.service,
          location: i.location,
          message: i.message,
          status: i.status,
          adminNote: i.adminNote ?? "",
          createdAt: i.createdAt.toISOString(),
        }))}
      />
      {pageCount > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted-foreground">Page {page} of {pageCount}</span>
          <div className="flex gap-2">
            {page > 1 && <Link href={`${tabHref(status)}&page=${page - 1}`} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">Previous</Link>}
            {page < pageCount && <Link href={`${tabHref(status)}&page=${page + 1}`} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">Next</Link>}
          </div>
        </nav>
      )}
    </>
  );
}
