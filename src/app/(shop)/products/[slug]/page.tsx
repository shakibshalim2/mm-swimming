import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, Truck, Wrench } from "lucide-react";
import { ProductGallery } from "@/components/shop/product-gallery";
import { ProductPurchase } from "@/components/shop/product-purchase";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/product-card";
import { RichText } from "@/components/shop/rich-text";
import { site } from "@/config/site";
import { getProductBySlug, getRelatedProducts } from "@/lib/catalog";
import { effectivePrice, splitProductName } from "@/lib/format";

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  const { title } = splitProductName(product.name);
  const description = product.description.replace(/[#*]+/g, "").replace(/\s+/g, " ").trim().slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      title: product.name,
      description,
      images: product.images[0] ? [{ url: product.images[0] }] : undefined,
    },
  };
}

export default function ProductPage(props: PageProps<"/products/[slug]">) {
  return (
    <div className="mx-auto max-w-7xl px-4 py-6 md:py-10">
      <Suspense fallback={<ProductSkeleton />}>
        <ProductContent params={props.params} />
      </Suspense>
    </div>
  );
}

function ProductSkeleton() {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div className="aspect-square animate-pulse rounded-md bg-muted" />
      <div className="space-y-4">
        <div className="h-8 w-3/4 animate-pulse rounded bg-muted" />
        <div className="h-5 w-1/2 animate-pulse rounded bg-muted" />
        <div className="h-10 w-1/3 animate-pulse rounded bg-muted" />
        <div className="h-12 animate-pulse rounded bg-muted" />
      </div>
    </div>
  );
}

async function ProductContent({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const product = await getProductBySlug(slug);
  if (!product) notFound();

  const { title, subtitle } = splitProductName(product.name);
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "Product",
    name: product.name,
    image: product.images.map((src) => new URL(src, site.url).toString()),
    description: product.description.slice(0, 500),
    sku: product.sku ?? undefined,
    brand: { "@type": "Brand", name: site.name },
    offers: {
      "@type": "Offer",
      priceCurrency: "BDT",
      price: effectivePrice(product),
      availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
      url: new URL(`/products/${product.slug}`, site.url).toString(),
    },
  };

  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <nav aria-label="Breadcrumb" className="mb-5 flex flex-wrap items-center gap-1 text-sm text-muted-foreground">
        <Link href="/" className="hover:text-ocean">Home</Link>
        <ChevronRight className="size-3.5" />
        <Link href="/products" className="hover:text-ocean">Products</Link>
        {product.category && (
          <>
            <ChevronRight className="size-3.5" />
            <Link href={`/products?category=${product.category.slug}`} className="hover:text-ocean">
              {product.category.name}
            </Link>
          </>
        )}
      </nav>

      <div className="grid gap-8 md:grid-cols-2 lg:gap-12">
        <ProductGallery images={product.images} alt={title} />

        <div>
          <h1 className="text-2xl leading-tight font-extrabold text-ocean-deep md:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
          {product.sku && <p className="mt-2 text-xs text-muted-foreground">Code: {product.sku}</p>}

          <ProductPurchase product={product} />

          <ul className="mt-6 grid gap-3 rounded-md border bg-secondary/40 p-4 font-bangla text-sm sm:grid-cols-3">
            <li className="flex items-center gap-2"><Truck className="size-5 shrink-0 text-ocean" /> সারা দেশে ডেলিভারি</li>
            <li className="flex items-center gap-2"><ShieldCheck className="size-5 shrink-0 text-ocean" /> ক্যাশ অন ডেলিভারি</li>
            <li className="flex items-center gap-2"><Wrench className="size-5 shrink-0 text-ocean" /> ইনস্টলেশন সাপোর্ট</li>
          </ul>
        </div>
      </div>

      <section className="mt-12 rounded-md border bg-card p-5 md:p-8" aria-labelledby="desc-heading">
        <h2 id="desc-heading" className="mb-4 text-lg font-bold text-ocean-deep">Description</h2>
        {product.description ? (
          <RichText text={product.description} />
        ) : (
          <p className="text-muted-foreground">No description yet.</p>
        )}
      </section>

      <section className="mt-12" aria-labelledby="related-heading">
        <h2 id="related-heading" className="mb-5 text-xl font-extrabold text-ocean-deep">Related Products</h2>
        <Suspense fallback={<ProductGridSkeleton count={4} />}>
          <Related productId={product.id} categoryId={product.category?.id ?? null} />
        </Suspense>
      </section>
    </>
  );
}

async function Related({ productId, categoryId }: { productId: number; categoryId: number | null }) {
  const products = await getRelatedProducts(productId, categoryId, 4);
  if (products.length === 0) return <p className="text-sm text-muted-foreground">No related products.</p>;
  return <ProductGrid products={products} />;
}
