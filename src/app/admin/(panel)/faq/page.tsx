import type { Metadata } from "next";
import { FaqManager } from "@/components/admin/faq-manager";
import { PageHeader } from "@/components/admin/ui";
import { faqGroups } from "@/config/faqs";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { ensureFaqRows } from "@/lib/faqs";
import { hasPermission } from "@/lib/permissions";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "FAQ" };

export default async function FaqAdminPage() {
  const [admin, lang] = await Promise.all([requirePermissionPage("pages"), getAdminLang()]);
  const t = makeT(lang);
  await ensureFaqRows();
  const rows = await prisma.faq.findMany({ orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  return (
    <>
      <PageHeader
        title={t("FAQ", "প্রশ্নোত্তর")}
        description={t("Questions and answers on the website. Each page shows its own topic; the home page shows them all.", "ওয়েবসাইটের প্রশ্ন-উত্তর। প্রতিটি পেজে তার বিষয়ের প্রশ্ন দেখায়, হোমপেজে সব একসাথে।")}
      />
      <FaqManager
        canDelete={hasPermission(admin, "delete")}
        groups={faqGroups.map((g) => ({ id: g.id, title: g.title }))}
        items={rows.map((r) => ({ id: r.id, group: r.group, question: r.question, answer: r.answer, isActive: r.isActive, sortOrder: r.sortOrder }))}
      />
    </>
  );
}
