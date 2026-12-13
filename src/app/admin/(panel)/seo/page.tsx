import type { Metadata } from "next";
import Link from "next/link";
import { CheckCircle2, CircleAlert } from "lucide-react";
import { CopyField } from "@/components/admin/copy-field";
import { Card, PageHeader, Pill } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/seo";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "SEO" };

/** Links to give Google / Meta, and products whose information is too thin to rank or sell. */
export default async function SeoPage() {
  const [, lang] = await Promise.all([requirePermissionPage("products"), getAdminLang()]);
  const t = makeT(lang);
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { name: "asc" },
    select: { id: true, name: true, sku: true, shortDescription: true, description: true, price: true, _count: { select: { images: true } } },
  });
  const issuesOf = (p: (typeof products)[number]) =>
    [
      p._count.images === 0 && t("No photo", "ছবি নেই"),
      p._count.images === 1 && t("Only one photo", "মাত্র একটি ছবি"),
      (p.description ?? "").replace(/\s+/g, " ").trim().length < 80 && t("Description too short", "বিবরণ খুব ছোট"),
      !p.shortDescription && t("No short description", "ছোট বিবরণ নেই"),
      !p.sku && t("No product code", "প্রোডাক্ট কোড নেই"),
      p.name.length > 150 && t("Name too long", "নাম অনেক বড়"),
      p.price <= 0 && t("No price", "দাম নেই"),
    ].filter((x): x is string => !!x);
  const flagged = products.map((p) => ({ ...p, issues: issuesOf(p) })).filter((p) => p.issues.length > 0);
  const inFeed = products.filter((p) => p._count.images > 0 && p.price > 0).length;

  return (
    <>
      <PageHeader title={t("SEO", "SEO")} description={t("Links for Google and Meta, and products that need better information.", "Google ও Meta-কে দেওয়ার লিংক, আর যে প্রোডাক্টের তথ্য আরও ভালো করা দরকার।")} />
      <div className="grid gap-5 xl:grid-cols-[1fr_1.3fr] [&>*]:min-w-0">
        <Card className="space-y-4 p-4 md:p-5">
          <h2 className="font-bold text-ocean-deep">{t("Links to submit", "যে লিংকগুলো দিতে হবে")}</h2>
          <CopyField label={t("Sitemap (Google Search Console)", "Sitemap (Google Search Console)")} value={absoluteUrl("/sitemap.xml")} />
          <CopyField label={t("Product feed (Google Merchant Center + Meta Catalog)", "প্রোডাক্ট ফিড (Google Merchant Center + Meta Catalog)")} value={absoluteUrl("/feeds/products.xml")} />
          <CopyField label="robots.txt" value={absoluteUrl("/robots.txt")} />
          <p className="font-bangla text-sm text-muted-foreground">
            {t(
              `${inFeed} of ${products.length} live products are in the feed (a product needs a photo and a price). The feed updates by itself when you change products.`,
              `${products.length}টি চালু প্রোডাক্টের মধ্যে ${inFeed}টি ফিডে আছে (ফিডে যেতে ছবি ও দাম লাগে)। প্রোডাক্ট বদলালে ফিড নিজে থেকে বদলায়।`,
            )}
          </p>
        </Card>
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b p-4">
            <h2 className="font-bold text-ocean-deep">{t("Products to improve", "যে প্রোডাক্টের তথ্য বাড়াতে হবে")}</h2>
            {flagged.length === 0 ? (
              <span className="flex items-center gap-1 text-sm font-semibold text-emerald-700">
                <CheckCircle2 className="size-4" /> {t("All good", "সব ঠিক আছে")}
              </span>
            ) : (
              <span className="flex items-center gap-1 text-sm font-semibold text-amber-700">
                <CircleAlert className="size-4" /> {flagged.length}
              </span>
            )}
          </div>
          <ul className="max-h-[70vh] divide-y overflow-y-auto">
            {flagged.map((p) => (
              <li key={p.id} className="flex flex-wrap items-center gap-2 px-4 py-3 text-sm">
                <Link href={`/admin/products/${p.id}`} className="min-w-0 flex-1 truncate font-semibold text-ocean hover:underline">
                  {p.name.split("|")[0].trim()}
                </Link>
                <span className="flex flex-wrap gap-1">
                  {p.issues.map((i) => (
                    <Pill key={i} tone="amber">
                      {i}
                    </Pill>
                  ))}
                </span>
              </li>
            ))}
          </ul>
        </Card>
      </div>
    </>
  );
}
