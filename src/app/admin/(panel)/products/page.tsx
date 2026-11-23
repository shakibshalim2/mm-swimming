import type { Metadata } from "next";
import Form from "next/form";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import type { Prisma } from "@/generated/prisma/client";
import { ProductsTable } from "@/components/admin/products-table";
import { Card, PageHeader, inputClass } from "@/components/admin/ui";
import { buttonVariants } from "@/components/ui/button";
import { requirePermissionPage } from "@/lib/auth";
import { hasPermission } from "@/lib/permissions";
import { prisma } from "@/lib/db";
import { cn } from "@/lib/utils";

export const metadata: Metadata = { title: "Products" };

function one(v: string | string[] | undefined) {
  return (Array.isArray(v) ? v[0] : v)?.trim() || undefined;
}

export default async function AdminProductsPage(props: PageProps<"/admin/products">) {
  const admin = await requirePermissionPage("products");
  const sp = await props.searchParams;
  const q = one(sp.q)?.slice(0, 100);
  const category = one(sp.category);
  const visibility = one(sp.visibility);

  const where: Prisma.ProductWhereInput = {
    ...(q ? { OR: [{ name: { contains: q, mode: "insensitive" } }, { sku: { contains: q, mode: "insensitive" } }] } : {}),
    ...(category === "none" ? { categoryId: null } : category ? { categoryId: Number(category) || -1 } : {}),
    ...(visibility === "active" ? { isActive: true } : {}),
    ...(visibility === "hidden" ? { isActive: false } : {}),
    ...(visibility === "out" ? { inStock: false } : {}),
  };

  const [products, categories] = await Promise.all([
    prisma.product.findMany({
      where,
      orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
      include: {
        images: { orderBy: { sortOrder: "asc" }, take: 1 },
        category: { select: { name: true } },
        _count: { select: { variants: true, orderItems: true } },
      },
    }),
    prisma.category.findMany({ orderBy: [{ sortOrder: "asc" }, { name: "asc" }], select: { id: true, name: true, parentId: true } }),
  ]);

  return (
    <>
      <PageHeader
        title="Products"
        description={`${products.length} টি প্রোডাক্ট`}
        actions={
          <Link href="/admin/products/new" className={cn(buttonVariants(), "h-9 px-3 font-semibold")}>
            <Plus /> Add product
          </Link>
        }
      />

      <Card className="mb-4 p-3">
        <Form action="/admin/products" className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-56 flex-1">
            <Search className="absolute top-2.5 left-3 size-4 text-muted-foreground" />
            <input name="q" defaultValue={q} placeholder="Name or product code…" className={cn(inputClass, "pl-9")} />
          </div>
          <select name="category" defaultValue={category ?? ""} className={cn(inputClass, "w-auto")}>
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.parentId ? "— " : ""}{c.name}</option>
            ))}
            <option value="none">No category</option>
          </select>
          <select name="visibility" defaultValue={visibility ?? ""} className={cn(inputClass, "w-auto")}>
            <option value="">All</option>
            <option value="active">Visible</option>
            <option value="hidden">Hidden</option>
            <option value="out">Out of stock</option>
          </select>
          <button className="h-9 rounded-md bg-ocean px-4 text-sm font-semibold text-white hover:bg-ocean-deep">Filter</button>
          {(q || category || visibility) && (
            <Link href="/admin/products" className="text-sm font-semibold text-ocean hover:underline">Clear</Link>
          )}
        </Form>
      </Card>

      <ProductsTable
        canDelete={hasPermission(admin, "delete")}
        categories={categories}
        products={products.map((p) => ({
          id: p.id,
          name: p.name,
          slug: p.slug,
          sku: p.sku,
          image: p.images[0]?.url ?? null,
          price: p.price,
          salePrice: p.salePrice,
          stock: p.stock,
          inStock: p.inStock,
          isActive: p.isActive,
          isFeatured: p.isFeatured,
          categoryName: p.category?.name ?? null,
          variantCount: p._count.variants,
          orderCount: p._count.orderItems,
        }))}
      />
    </>
  );
}
