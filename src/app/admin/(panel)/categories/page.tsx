import type { Metadata } from "next";
import { CategoryManager } from "@/components/admin/category-manager";
import { PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const [admin, lang] = await Promise.all([requirePermissionPage("categories"), getAdminLang()]);
  const t = makeT(lang);
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: true } } },
  });
  return (
    <>
      <PageHeader title={t("Categories", "ক্যাটাগরি")} description={t("Two levels: main categories and sub-categories", "দুই স্তর: প্রধান ক্যাটাগরি ও sub-category")} />
      <CategoryManager
        canDelete={hasPermission(admin, "delete")}
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          parentId: c.parentId,
          sortOrder: c.sortOrder,
          productCount: c._count.products,
        }))}
      />
    </>
  );
}
