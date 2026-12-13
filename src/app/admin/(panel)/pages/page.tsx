import type { Metadata } from "next";
import { GalleryEditor } from "@/components/admin/pages/gallery-editor";
import { PolicyList } from "@/components/admin/pages/policy-list";
import { PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { getHomeGallery, getPolicyPages } from "@/lib/pages";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Pages & Photos" };

const dateFmt = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "Asia/Dhaka" });

export default async function PagesAdminPage() {
  const [, lang] = await Promise.all([requirePermissionPage("pages"), getAdminLang()]);
  const t = makeT(lang);
  const [pages, gallery] = await Promise.all([getPolicyPages(), getHomeGallery()]);

  return (
    <>
      <PageHeader title={t("Pages & Photos", "পেজ ও ছবি")} description={t("Policy page text and on/off, and the home page photos.", "নীতিমালা পেজের লেখা ও চালু/বন্ধ, আর হোমপেজের ছবি এখান থেকে বদলান।")} />

      <section aria-labelledby="policy-heading" className="mb-10">
        <h2 id="policy-heading" className="mb-1 text-lg font-bold text-ocean-deep">{t("Policy pages", "নীতিমালা পেজ")}</h2>
        <p className="mb-4 font-bangla text-sm text-muted-foreground">
          {t("Turned off, a page disappears from the website and footer. The text is kept, so you can turn it on again.", "বন্ধ করলে পেজটি ওয়েবসাইট ও ফুটার থেকে লুকিয়ে যাবে। লেখা থেকে যাবে, পরে আবার চালু করা যাবে।")}
        </p>
        <PolicyList
          pages={pages.map((p) => ({
            slug: p.slug,
            label: p.label,
            title: p.title,
            enabled: p.enabled,
            isDefault: p.isDefault,
            updated: p.updatedAt ? dateFmt.format(p.updatedAt) : null,
          }))}
        />
      </section>

      <section aria-labelledby="gallery-heading">
        <h2 id="gallery-heading" className="mb-1 text-lg font-bold text-ocean-deep">{t("Home page photos: “Kinds of work we do”", "হোমপেজের ছবি: “যে ধরনের কাজ করি”")}</h2>
        <p className="mb-4 font-bangla text-sm text-muted-foreground">
          {t("Use photos of your own projects. JPG/PNG/WebP, up to 8 MB. They are resized automatically to load fast.", "নিজেদের প্রজেক্টের ছবি দিন। JPG/PNG/WebP, ৮ MB পর্যন্ত। ছবি নিজে থেকেই ছোট ও দ্রুত লোড হওয়ার মতো করে রাখা হবে।")}
        </p>
        <GalleryEditor initial={gallery} />
      </section>
    </>
  );
}
