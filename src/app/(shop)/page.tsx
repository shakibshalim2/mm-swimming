import { Suspense } from "react";
import type { Metadata } from "next";
import Link from "next/link";
import { connection } from "next/server";
import { ContactCta } from "@/components/shop/home/contact-cta";
import { Hero } from "@/components/shop/home/hero";
import { HomeFaq } from "@/components/shop/home/home-faq";
import { PoolCare } from "@/components/shop/home/pool-care";
import { Testimonials } from "@/components/shop/home/testimonials";
import { Services } from "@/components/shop/home/services";
import { WhyUs } from "@/components/shop/home/why-us";
import { WorkGallery } from "@/components/shop/home/work-gallery";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/product-card";
import { SiteJsonLd } from "@/components/seo/site-json-ld";
import { buttonVariants } from "@/components/ui/button";
import { getCategories, getDeliveryTime, getFeaturedProducts } from "@/lib/catalog";
import { shopCategories } from "@/lib/catalog-filters";
import { baseOpenGraph } from "@/lib/seo";
import { cn } from "@/lib/utils";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
  openGraph: { ...baseOpenGraph, url: "/" },
};

export default function HomePage() {
  return (
    <>
      <Suspense fallback={null}>
        <SiteJsonLd />
      </Suspense>
      <Hero />
      <section className="mx-auto max-w-7xl px-4 py-14 md:py-20" aria-labelledby="products-heading">
        <div className="mb-8 flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="max-w-2xl">
            <h2 id="products-heading" className="font-display text-3xl font-bold text-ocean-deep md:text-4xl">
              পুলের যন্ত্রপাতি ও এক্সেসরিজ
            </h2>
            <p className="mt-3 font-bangla text-lg text-muted-foreground">
              পুল পরিষ্কার, রক্ষণাবেক্ষণ ও লাইটিংয়ের জন্য মানসম্মত যন্ত্রপাতি। কল বা WhatsApp-এ অর্ডার করা যায়।
            </p>
          </div>
          <Suspense fallback={null}>
            <CategoryLinks />
          </Suspense>
        </div>
        <Suspense fallback={<ProductGridSkeleton />}>
          <FeaturedProducts />
        </Suspense>
        <div className="mt-10 text-center">
          <Link href="/products" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-12 border-ocean/30 px-6 text-base font-bold text-ocean-deep")}>
            সব প্রোডাক্ট দেখুন
          </Link>
        </div>
      </section>
      <WorkGallery />
      <WhyUs />
      <Services />
      <PoolCare />
      <Suspense fallback={null}>
        <Testimonials />
      </Suspense>
      <HomeFaq />
      <ContactCta />
    </>
  );
}

async function CategoryLinks() {
  await connection();
  const categories = shopCategories(await getCategories());
  return (
    <nav aria-label="Product categories" className="flex flex-wrap gap-2">
      {categories.map((c) => (
        <Link
          key={c.id}
          href={`/products?category=${c.slug}`}
          className="rounded-full bg-shallow px-4 py-2 text-sm font-semibold text-ocean-deep transition-colors hover:bg-ocean hover:text-white"
        >
          {c.name} <span className="opacity-60">{c.productCount}</span>
        </Link>
      ))}
    </nav>
  );
}

async function FeaturedProducts() {
  await connection();
  const [products, delivery] = await Promise.all([getFeaturedProducts(8), getDeliveryTime()]);
  return <ProductGrid products={products} delivery={delivery} />;
}
