import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import type { Prisma } from "@/generated/prisma/client";
import { Card, PageHeader, Pill, inputClass } from "@/components/admin/ui";
import { fieldLabel } from "@/lib/activity";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requireOwnerPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { formatDateTime } from "@/lib/format";
import { dhakaDayStart, dhakaDaysAgo } from "@/lib/orders";
import { cn } from "@/lib/utils";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Activity history" };

const PAGE_SIZE = 50;
const SECTIONS: Record<string, string> = {
  auth: "Login",
  orders: "Orders",
  customers: "Customers",
  inquiries: "Inquiries",
  products: "Products",
  categories: "Categories",
  settings: "Settings",
  integrations: "Integrations",
  team: "Team",
};
const SECTION_TONE: Record<string, "neutral" | "green" | "red" | "blue" | "amber"> = {
  auth: "neutral",
  orders: "blue",
  products: "green",
  team: "amber",
  integrations: "amber",
  settings: "amber",
};

function one(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
}

const show = (v: unknown) => (v === null || v === undefined || v === "" ? "—" : typeof v === "object" ? JSON.stringify(v) : String(v));

/** Changed fields as "field: before → after"; anything else as formatted JSON. */
function Details({ value }: { value: Prisma.JsonValue }) {
  if (value && typeof value === "object" && !Array.isArray(value)) {
    const entries = Object.entries(value);
    if (entries.length && entries.every(([, v]) => Array.isArray(v) && v.length === 2)) {
      return (
        <table className="w-full text-xs">
          <tbody className="divide-y">
            {entries.map(([field, v]) => {
              const [before, after] = v as [unknown, unknown];
              return (
                <tr key={field}>
                  <td className="py-1 pr-3 align-top font-semibold whitespace-nowrap">{fieldLabel(field)}</td>
                  <td className="py-1 pr-2 align-top break-all text-rose-700 line-through decoration-rose-300">{show(before)}</td>
                  <td className="py-1 align-top break-all text-emerald-700">{show(after)}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      );
    }
  }
  return <pre className="overflow-x-auto text-xs whitespace-pre-wrap break-all">{JSON.stringify(value, null, 2)}</pre>;
}

export default async function ActivityPage(props: PageProps<"/admin/activity">) {
  const [, lang] = await Promise.all([requireOwnerPage(), getAdminLang()]);
  const t = makeT(lang);
  const sp = await props.searchParams;
  const userParam = one(sp.user);
  const section = one(sp.section);
  const q = one(sp.q)?.slice(0, 100);
  let from = one(sp.from);
  let to = one(sp.to);
  if (from && !dhakaDayStart(from)) from = undefined;
  if (to && !dhakaDayStart(to)) to = undefined;
  if (from && to && from > to) [from, to] = [to, from];
  const requestedPage = Math.max(1, Number.parseInt(one(sp.page) ?? "1", 10) || 1);

  const userId = userParam && /^\d{1,9}$/.test(userParam) ? Number(userParam) : undefined;
  const createdAt: Prisma.DateTimeFilter = {};
  if (from) createdAt.gte = dhakaDayStart(from)!;
  if (to) createdAt.lt = new Date(dhakaDayStart(to)!.getTime() + 86400_000);

  const where: Prisma.ActivityLogWhereInput = {
    ...(userParam === "system" ? { adminId: null } : userId ? { adminId: userId } : {}),
    ...(section && section in SECTIONS ? { section } : {}),
    ...(from || to ? { createdAt } : {}),
    ...(q
      ? {
          OR: [
            { summary: { contains: q, mode: "insensitive" } },
            { entityId: { contains: q, mode: "insensitive" } },
            { adminName: { contains: q, mode: "insensitive" } },
          ],
        }
      : {}),
  };

  const [total, users] = await Promise.all([
    prisma.activityLog.count({ where }),
    prisma.adminUser.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, role: true } }),
  ]);
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(requestedPage, pageCount);
  const logs = await prisma.activityLog.findMany({
    where,
    orderBy: { createdAt: "desc" },
    skip: (page - 1) * PAGE_SIZE,
    take: PAGE_SIZE,
  });

  const params = { user: userParam, section, q, from, to };
  const href = (change: Record<string, string | number | undefined>) => {
    const s = new URLSearchParams();
    for (const [k, v] of Object.entries({ ...params, ...change })) if (v !== undefined && v !== "" && !(k === "page" && String(v) === "1")) s.set(k, String(v));
    const qs = s.toString();
    return qs ? `/admin/activity?${qs}` : "/admin/activity";
  };
  const today = dhakaDaysAgo(0);

  return (
    <>
      <PageHeader
        title={t("Activity history", "কাজের ইতিহাস")}
        description={t(`Who did what and when: ${total} records. Only the main admin can see this.`, `কে কখন কী করেছেন: ${total} টি রেকর্ড। এটি শুধু মূল অ্যাডমিন দেখতে পারেন।`)}
      />

      <Card className="mb-4 p-3">
        <Form action="/admin/activity" className="flex flex-wrap items-end gap-2">
          <select name="user" defaultValue={userParam ?? ""} aria-label={t("Person", "ব্যক্তি")} className={cn(inputClass, "w-auto")}>
            <option value="">{t("Everyone", "সবাই")}</option>
            {users.map((u) => (
              <option key={u.id} value={u.id}>{u.name}{u.role === "OWNER" ? " (Main admin)" : ""}</option>
            ))}
            <option value="system">Steadfast (auto)</option>
          </select>
          <select name="section" defaultValue={section ?? ""} aria-label={t("Section", "অংশ")} className={cn(inputClass, "w-auto")}>
            <option value="">{t("All sections", "সব অংশ")}</option>
            {Object.entries(SECTIONS).map(([k, label]) => (
              <option key={k} value={k}>{label}</option>
            ))}
          </select>
          <input name="q" defaultValue={q} maxLength={100} placeholder={t("Order no, product, name…", "অর্ডার নং, প্রোডাক্ট, নাম…")} aria-label={t("Search", "খুঁজুন")} className={cn(inputClass, "w-56")} />
          <label className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
            {t("From", "থেকে")} <input type="date" name="from" defaultValue={from} max={today} className={cn(inputClass, "w-auto")} />
          </label>
          <label className="flex items-center gap-1 text-xs font-semibold text-muted-foreground">
            {t("To", "পর্যন্ত")} <input type="date" name="to" defaultValue={to} max={today} className={cn(inputClass, "w-auto")} />
          </label>
          <button className="h-9 rounded-md bg-ocean px-4 text-sm font-semibold text-white hover:bg-ocean-deep">{t("Filter", "ফিল্টার")}</button>
          {(userParam || section || q || from || to) && (
            <Link href="/admin/activity" className="self-center text-sm font-semibold text-ocean hover:underline">{t("Clear", "মুছুন")}</Link>
          )}
        </Form>
      </Card>

      {logs.length === 0 ? (
        <Card className="p-12 text-center text-sm text-muted-foreground">{t("No records.", "কোনো রেকর্ড নেই।")}</Card>
      ) : (
        <Card className="divide-y">
          {logs.map((log) => (
            <div key={log.id} className="flex flex-col gap-1 p-3 sm:flex-row sm:gap-4">
              <div className="shrink-0 text-xs text-muted-foreground sm:w-36">
                <p>{formatDateTime(log.createdAt)}</p>
                {log.ip && <p className="font-mono">{log.ip}</p>}
              </div>
              <div className="min-w-0 flex-1 space-y-1">
                <p className="flex flex-wrap items-center gap-2 text-sm">
                  <Link href={href({ user: log.adminId ?? "system", page: 1 })} className="font-semibold text-ocean-deep hover:underline">
                    {log.adminName}
                  </Link>
                  <Pill tone={SECTION_TONE[log.section] ?? "neutral"}>{SECTIONS[log.section] ?? log.section}</Pill>
                  {log.action.endsWith("delete") || log.action === "auth.login_failed" || log.action === "auth.login_blocked" ? (
                    <Pill tone="red">{log.action}</Pill>
                  ) : null}
                </p>
                <p className="font-bangla text-sm">{log.summary}</p>
                {log.details !== null && (
                  <details className="rounded-md bg-muted/50 px-3 py-1.5">
                    <summary className="cursor-pointer text-xs font-semibold text-muted-foreground">{t("Details", "বিস্তারিত")}</summary>
                    <div className="mt-2">
                      <Details value={log.details} />
                    </div>
                  </details>
                )}
              </div>
            </div>
          ))}
        </Card>
      )}

      {pageCount > 1 && (
        <nav className="mt-4 flex items-center justify-between text-sm" aria-label="Pagination">
          <span className="text-muted-foreground">{t(`Page ${page} of ${pageCount}`, `পেজ ${page} / ${pageCount}`)}</span>
          <div className="flex gap-2">
            {page > 1 && <Link href={href({ page: page - 1 })} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">{t("Previous", "আগের")}</Link>}
            {page < pageCount && <Link href={href({ page: page + 1 })} className="rounded-md border bg-card px-3 py-1.5 font-semibold hover:border-ocean">{t("Next", "পরের")}</Link>}
          </div>
        </nav>
      )}
    </>
  );
}
