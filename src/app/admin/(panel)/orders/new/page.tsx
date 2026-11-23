import type { Metadata } from "next";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";
import { ManualOrderForm } from "@/components/admin/manual-order-form";
import { PageHeader } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { effectivePrice } from "@/lib/format";

export const metadata: Metadata = { title: "New order" };

export default async function NewOrderPage() {
  await requirePermissionPage("orders");
  const [cities, products, settings] = await Promise.all([
    prisma.city.findMany({ orderBy: { name: "asc" }, select: { id: true, name: true, insideDhaka: true } }),
    prisma.product.findMany({
      orderBy: [{ isActive: "desc" }, { sortOrder: "asc" }, { id: "asc" }],
      select: {
        id: true,
        name: true,
        sku: true,
        price: true,
        salePrice: true,
        isActive: true,
        inStock: true,
        images: { orderBy: { sortOrder: "asc" }, take: 1, select: { url: true } },
        variants: {
          orderBy: { sortOrder: "asc" },
          select: { id: true, name: true, price: true, salePrice: true, inStock: true },
        },
      },
    }),
    prisma.siteSetting.findUnique({ where: { id: 1 } }),
  ]);

  return (
    <>
      <Link href="/admin/orders" className="mb-3 inline-flex items-center gap-1 text-sm font-semibold text-ocean hover:underline">
        <ArrowLeft className="size-4" /> Orders
      </Link>
      <PageHeader title="New order" description="ফোন, WhatsApp বা Facebook-এ পাওয়া অর্ডার এখানে তুলুন" />
      <ManualOrderForm
        cities={cities}
        fees={{ inside: settings?.deliveryFeeInsideDhaka ?? 80, outside: settings?.deliveryFeeOutsideDhaka ?? 150 }}
        products={products.map((p) => ({
          id: p.id,
          name: p.name.split("|")[0].trim(),
          fullName: p.name,
          sku: p.sku,
          price: effectivePrice(p),
          isActive: p.isActive,
          inStock: p.inStock,
          image: p.images[0]?.url ?? null,
          variants: p.variants.map((v) => ({ id: v.id, name: v.name, price: effectivePrice(v), inStock: v.inStock })),
        }))}
      />
    </>
  );
}
