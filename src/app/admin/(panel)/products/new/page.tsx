import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ProductForm } from "@/components/admin/product-form";
import { PageHeader } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db";

export const metadata: Metadata = { title: "New product" };

export default async function NewProductPage() {
  const admin = await requirePermissionPage("products");
  const categories = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    select: { id: true, name: true, parentId: true },
  });
  return (
    <>
      <Link href="/admin/products" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ocean hover:underline">
        <ArrowLeft className="size-4" /> Products
      </Link>
      <PageHeader title="New product" />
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
