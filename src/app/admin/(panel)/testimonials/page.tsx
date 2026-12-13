import type { Metadata } from "next";
import { TestimonialsManager } from "@/components/admin/testimonials-manager";
import { PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage() {
  const [admin, lang] = await Promise.all([requirePermissionPage("pages"), getAdminLang()]);
  const tr = makeT(lang);
  const items = await prisma.testimonial.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "desc" }] });
  return (
    <>
      <PageHeader
        title={tr("Testimonials", "টেস্টিমোনিয়াল")}
        description={tr("What customers say. Active ones show on the home page; with none, that section stays hidden.", "কাস্টমারের রিভিউ। চালু থাকা রিভিউ হোমপেজে দেখাবে; একটিও না থাকলে অংশটি লুকানো থাকে।")}
      />
      <TestimonialsManager
        canDelete={hasPermission(admin, "delete")}
        items={items.map((t) => ({ id: t.id, name: t.name, place: t.place ?? "", text: t.text, rating: t.rating, photo: t.photo, isActive: t.isActive, sortOrder: t.sortOrder }))}
      />
    </>
  );
}
