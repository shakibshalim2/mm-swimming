import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  const [admin, lang] = await Promise.all([requirePermissionPage("products"), getAdminLang()]);
  const t = makeT(lang);
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, parentId: true },
  });
  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ocean hover:underline">
        <ArrowLeft className="size-4" /> {t("Products", "প্রোডাক্ট")}
      </Link>
      <PageHeader title={t("New product", "নতুন প্রোডাক্ট")} />
      <ProductForm
        canDelete={hasPermission(admin, "delete")}
        categories={categories}
        initial={{
          id: null,
          name: "",
          slug: "",
          sku: "",
          shortDescription: "",
          description: "",
          price: 0,
          salePrice: null,
          costPrice: null,
          videoUrl: "",
          seoTitle: "",
          seoDescription: "",
          datasheetUrl: "",
          stock: 0,
          inStock: true,
          isActive: true,
          isFeatured: false,
          categoryId: null,
          sortOrder: 0,
          images: [],
          variants: [],
        }}
      />
    </>
  );
}
