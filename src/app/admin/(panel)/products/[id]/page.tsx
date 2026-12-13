import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ArrowLeft, ExternalLink } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Edit product" };

export default async function EditProductPage(props: PageProps<"/admin/products/[id]">) {
  const [admin, lang] = await Promise.all([requirePermissionPage("products"), getAdminLang()]);
  const t = makeT(lang);
  const id = Number((await props.params).id);
  if (!Number.isInteger(id) || id <= 0) notFound();

  const [product, categories] = await Promise.all([
    prisma.product.findUnique({
      where: { id },
      include: { images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { sortOrder: "asc" } } },
    }),
    prisma.category.findMany({
      orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
      select: { id: true, name: true, parentId: true },
    }),
  ]);
  if (!product) notFound();

  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ocean hover:underline">
        <ArrowLeft className="size-4" /> {t("Products", "প্রোডাক্ট")}
      </Link>
      <PageHeader
        title={t("Edit product", "প্রোডাক্ট এডিট")}
        description={product.name}
        actions={
          <a href={`/products/${product.slug}`} target="_blank" className="inline-flex h-8 items-center gap-1.5 rounded-lg border bg-background px-2.5 text-sm font-medium hover:bg-muted">
            <ExternalLink className="size-4" /> {t("View", "দেখুন")}
          </a>
        }
      />
      <ProductForm
        canDelete={hasPermission(admin, "delete")}
        key={product.updatedAt.toISOString()}
        categories={categories}
        initial={{
          id: product.id,
          name: product.name,
          slug: product.slug,
          sku: product.sku ?? "",
          shortDescription: product.shortDescription ?? "",
          description: product.description,
          price: product.price,
          salePrice: product.salePrice,
          costPrice: product.costPrice,
          videoUrl: product.videoUrl ?? "",
          seoTitle: product.seoTitle ?? "",
          seoDescription: product.seoDescription ?? "",
          datasheetUrl: product.datasheetUrl ?? "",
          stock: product.stock,
          inStock: product.inStock,
          isActive: product.isActive,
          isFeatured: product.isFeatured,
          categoryId: product.categoryId,
          sortOrder: product.sortOrder,
          images: product.images.map((i) => i.url),
          variants: product.variants.map((v) => ({
            id: v.id,
            name: v.name,
            sku: v.sku ?? "",
            price: v.price,
            salePrice: v.salePrice,
            costPrice: v.costPrice,
            stock: v.stock,
            inStock: v.inStock,
            imageUrl: v.imageUrl,
          })),
        }}
      />
    </>
  );
}
