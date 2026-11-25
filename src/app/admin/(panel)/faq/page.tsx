import type { Metadata } from "next";
import { FaqManager } from "@/components/admin/faq-manager";
import { PageHeader } from "@/components/admin/ui";
import { faqGroups } from "@/config/faqs";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureFaqRows } from "@/lib/faqs";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "FAQ" };

export default async function FaqAdminPage() {
  const admin = await requirePermissionPage("pages");
  await ensureFaqRows();
  const rows = await prisma.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  return (
    <>
      <PageHeader title="FAQ" description="ওয়েবসাইটের প্রশ্ন-উত্তর। প্রতিটি পেজে তার বিষয়ের প্রশ্ন দেখায়, হোমপেজে সব একসাথে।" />
      <FaqManager
        canDelete={hasPermission(admin, "delete")}
        groups={faqGroups.map((g) => ({ id: g.id, title: g.title }))}
        items={rows.map((r) => ({ id: r.id, group: r.group, question: r.question, answer: r.answer, isActive: r.isActive, sortOrder: r.sortOrder }))}
      />
    </>
  );
}
