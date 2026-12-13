import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ChevronRight, ShieldCheck, ShoppingBag, Truck, Wrench, FileText } from "lucide-react";
import { ProductGallery } from "@/components/shop/product-gallery";
import { ProductPurchase } from "@/components/shop/product-purchase";
import { ProductGrid, ProductGridSkeleton, Stars } from "@/components/shop/product-card";
import { ProductReviews } from "@/components/shop/product-reviews";
import { ProductVideo } from "@/components/shop/product-video";
import { RichText } from "@/components/shop/rich-text";
import { JsonLd } from "@/components/seo/json-ld";
import { PageFaq } from "@/components/shop/faq/faq-section";
import { site } from "@/config/site";
import { getDeliveryTime, getProductBySlug, getProductReviews, getRelatedProducts } from "@/lib/catalog";
import { effectivePrice, splitProductName } from "@/lib/format";
import { absoluteUrl, baseOpenGraph } from "@/lib/seo";

export async function generateMetadata(props: PageProps<"/products/[slug]">): Promise<Metadata> {
  const { slug } = await props.params;
  const product = await getProductBySlug(slug);
  if (!product) return { title: "Product not found" };
  const { title: name } = splitProductName(product.name);
  // Admin → Products → edit → SEO boxes win; otherwise made from the name and description
  const title = product.seoTitle || name;
  const description = product.seoDescription || product.description.replace(/[#*]+/g, "").replace(/\s+/g, " ").trim().slice(0, 160);
  return {
    title,
    description,
    alternates: { canonical: `/products/${product.slug}` },
    openGraph: {
      ...baseOpenGraph,
      url: `/products/${product.slug}`,
      title: product.name,
      description,
      images: product.images[0] ? [{ url: product.images[0], alt: title }] : undefined,
    },
    twitter: { card: "summary_large_image", title: product.name, description },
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
    <div className="grid gap-8 md:grid-cols-2 lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(290px,0.85fr)]">
      <div className="aspect-square animate-pulse rounded-2xl bg-muted" />
      <div className="hidden h-96 animate-pulse rounded-3xl bg-muted lg:block" />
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
  const [delivery, reviews] = await Promise.all([getDeliveryTime(), getProductReviews(product.id)]);

  const { title, subtitle } = splitProductName(product.name);
  const url = absoluteUrl(`/products/${product.slug}`);
  const crumbs = [
    { name: "Home", item: absoluteUrl("/") },
    { name: "Products", item: absoluteUrl("/products") },
    ...(product.category ? [{ name: product.category.name, item: absoluteUrl(`/products?category=${product.category.slug}`) }] : []),
    { name: title, item: url },
  ];
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "Product",
        name: product.name,
        image: product.images.map((src) => absoluteUrl(src)),
        description: product.description.replace(/[#*]+/g, "").slice(0, 500),
        sku: product.sku ?? undefined,
        category: product.category?.name,
        offers: {
          "@type": "Offer",
          url,
          priceCurrency: "BDT",
          price: effectivePrice(product),
          itemCondition: "https://schema.org/NewCondition",
          availability: product.inStock ? "https://schema.org/InStock" : "https://schema.org/OutOfStock",
          seller: { "@type": "Organization", name: site.name },
        },
        ...(product.reviewCount > 0 && product.rating
          ? {
              aggregateRating: { "@type": "AggregateRating", ratingValue: product.rating, reviewCount: product.reviewCount, bestRating: 5, worstRating: 1 },
              review: reviews.items.slice(0, 5).map((r) => ({
                "@type": "Review",
                author: { "@type": "Person", name: r.name },
                datePublished: r.date.slice(0, 10),
                reviewBody: r.text.slice(0, 500),
                reviewRating: { "@type": "Rating", ratingValue: r.rating, bestRating: 5 },
              })),
            }
          : {}),
      },
      {
        "@type": "BreadcrumbList",
        itemListElement: crumbs.map((c, i) => ({ "@type": "ListItem", position: i + 1, ...c })),
      },
    ],
  };

  return (
    <>
      <JsonLd data={jsonLd} />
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

      {/* Phones: photos → info → order box → details. Tablets: 2 columns. Large screens: photos | info | order box */}
      <div className="grid gap-6 [grid-template-areas:'g'_'i'_'b'_'d'] md:grid-cols-2 md:gap-8 md:[grid-template-areas:'g_i'_'g_b'_'d_d'] lg:grid-cols-[minmax(0,1.1fr)_minmax(0,1fr)_minmax(290px,0.85fr)] lg:grid-rows-[auto_1fr] lg:[grid-template-areas:'g_i_b'_'g_d_b']">
        <div className="[grid-area:g]">
          <ProductGallery images={product.images} alt={title} />
          <ProductVideo url={product.videoUrl} title={title} />
        </div>

        <div className="[grid-area:i]">
          {product.category && (
            <Link href={`/products?category=${product.category.slug}`} className="text-sm font-semibold text-ocean hover:underline">
              {product.category.name}
            </Link>
          )}
          <h1 className="mt-1 font-display text-2xl leading-tight font-bold text-ocean-deep md:text-3xl">{title}</h1>
          {subtitle && <p className="mt-2 text-muted-foreground">{subtitle}</p>}
          <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm">
            <a href="#reviews" className="inline-flex items-center gap-1.5 hover:text-ocean">
              <Stars rating={product.rating ?? 0} className="[&_svg]:size-4" />
              <span className="underline-offset-2 hover:underline">
                {product.reviewCount > 0 ? `${product.rating?.toFixed(1)} · ${product.reviewCount} টি রিভিউ` : "এখনো রিভিউ নেই"}
              </span>
            </a>
            {product.sold > 0 && (
              <span className="inline-flex items-center gap-1.5 text-muted-foreground">
                <ShoppingBag className="size-4" /> {product.sold} পিস বিক্রি হয়েছে
              </span>
            )}
          </div>
          {product.sku && <p className="mt-2 text-xs text-muted-foreground">Code: {product.sku}</p>}
          {product.shortDescription && <p className="mt-4 font-bangla text-foreground/80">{product.shortDescription}</p>}
          {product.datasheetUrl && (
            <a href={product.datasheetUrl} target="_blank" rel="noopener noreferrer" className="mt-3 inline-flex items-center gap-1.5 text-sm font-semibold text-ocean hover:underline">
              <FileText className="size-4" /> ডেটাশিট / ম্যানুয়াল (PDF)
            </a>
          )}
          <ul className="mt-5 grid gap-2 rounded-2xl bg-shallow/50 p-4 font-bangla text-sm sm:grid-cols-3 lg:grid-cols-1 xl:grid-cols-3">
            <li className="flex items-center gap-2"><Truck className="size-5 shrink-0 text-ocean" /> সারা দেশে ডেলিভারি</li>
            <li className="flex items-center gap-2"><ShieldCheck className="size-5 shrink-0 text-ocean" /> ক্যাশ অন ডেলিভারি</li>
            <li className="flex items-center gap-2"><Wrench className="size-5 shrink-0 text-ocean" /> ইনস্টলেশন সাপোর্ট</li>
          </ul>
        </div>

        <div className="[grid-area:b] lg:sticky lg:top-36 lg:self-start">
          <ProductPurchase product={product} delivery={delivery} />
        </div>

        <section className="min-w-0 [grid-area:d]" aria-labelledby="desc-heading">
          <details open className="faq group rounded-2xl border bg-card">
            <summary className="flex cursor-pointer list-none items-center justify-between p-5 md:px-6">
              <h2 id="desc-heading" className="text-lg font-bold text-ocean-deep">প্রোডাক্টের বিস্তারিত</h2>
              <ChevronRight className="size-5 rotate-90 text-muted-foreground transition-transform group-open:-rotate-90" />
            </summary>
            <div className="border-t p-5 md:px-6">
              {product.description ? <RichText text={product.description} /> : <p className="text-muted-foreground">বিস্তারিত শীঘ্রই যোগ হবে। জানতে কল করুন।</p>}
            </div>
          </details>
        </section>
      </div>

      <ProductReviews items={reviews.items} stars={reviews.stars} rating={product.rating} count={product.reviewCount} />

      <section className="mt-12" aria-labelledby="related-heading">
        <h2 id="related-heading" className="font-display mb-5 text-2xl font-bold text-ocean-deep">Related Products</h2>
        <Suspense fallback={<ProductGridSkeleton count={4} />}>
          <Related productId={product.id} categoryId={product.category?.id ?? null} />
        </Suspense>
      </section>

      <Suspense fallback={null}>
        <PageFaq ids={["order", "delivery", "returns"]} className="mt-12 border-t px-0" />
      </Suspense>
    </>
  );
}

async function Related({ productId, categoryId }: { productId: number; categoryId: number | null }) {
  const [products, delivery] = await Promise.all([getRelatedProducts(productId, categoryId, 4), getDeliveryTime()]);
  if (products.length === 0) return <p className="text-sm text-muted-foreground">No related products.</p>;
  return <ProductGrid products={products} delivery={delivery} />;
}
