import type { Metadata } from "next";
import { TestimonialsManager } from "@/components/admin/testimonials-manager";
import { PageHeader } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "Testimonials" };

export default async function TestimonialsPage() {
  const admin = await requirePermissionPage("pages");
  const items = await prisma.testimonial.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "desc" }] });
  return (
    <>
      <PageHeader title="Testimonials" description="কাস্টমারের রিভিউ। চালু থাকা রিভিউ হোমপেজে দেখাবে; একটিও না থাকলে অংশটি লুকানো থাকে।" />
      <TestimonialsManager
        canDelete={hasPermission(admin, "delete")}
        items={items.map((t) => ({ id: t.id, name: t.name, place: t.place ?? "", text: t.text, rating: t.rating, photo: t.photo, isActive: t.isActive, sortOrder: t.sortOrder }))}
      />
    </>
  );
}
