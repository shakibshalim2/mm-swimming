import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { ArrowRight, BadgeCheck, Cpu, Headset, Phone, ShieldCheck, Users } from "lucide-react";
import { ProductGrid, ProductGridSkeleton } from "@/components/shop/product-card";
import { ServiceIcon } from "@/components/shop/service-icon";
import { WhatsAppIcon } from "@/components/shop/icons";
import { buttonVariants } from "@/components/ui/button";
import { clientTypes, highlights, services, site, whatsappLink } from "@/config/site";
import { getCategories, getFeaturedProducts } from "@/lib/catalog";
import { shopCategories } from "@/lib/catalog-filters";
import { cn } from "@/lib/utils";

const highlightIcons = [Cpu, Users, ShieldCheck, Headset];

export default function HomePage() {
  return (
    <>
      <Hero />
      <Services />
      <section className="mx-auto max-w-7xl px-4 py-14 md:py-20" aria-labelledby="products-heading">
        <div className="mb-8 flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-sm font-bold tracking-widest text-ocean uppercase">Shop</p>
            <h2 id="products-heading" className="mt-1 text-2xl font-extrabold text-ocean-deep md:text-3xl">
              Pool Equipment & Accessories
            </h2>
            <p className="mt-2 font-bangla text-muted-foreground">
              পুল পরিষ্কার, রক্ষণাবেক্ষণ ও লাইটিংয়ের জন্য মানসম্মত যন্ত্রপাতি।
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
          <Link href="/products" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6 text-base font-bold")}>
            সব প্রোডাক্ট দেখুন <ArrowRight />
          </Link>
        </div>
      </section>
      <WhyUs />
      <ContactCta />
    </>
  );
}

function Hero() {
  return (
    <section className="bg-water relative overflow-hidden text-white">
      <div className="caustics absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto grid max-w-7xl items-center gap-10 px-4 pt-14 pb-24 md:pt-20 md:pb-32 lg:grid-cols-[1.25fr_1fr]">
        <div>
          <p className="inline-flex items-center gap-2 rounded-full border border-white/20 bg-white/10 px-3 py-1 text-xs font-bold tracking-widest uppercase">
            <span className="size-1.5 rounded-full bg-aqua" /> {site.name}
          </p>
          <h1 className="mt-5 font-bangla text-3xl leading-tight font-bold text-balance sm:text-4xl lg:text-5xl">
            {site.tagline}
          </h1>
          <p className="mt-5 max-w-xl font-bangla text-lg text-white/80">{site.description}</p>
          <div className="mt-8 flex flex-wrap gap-3">
            <Link
              href="/products"
              className={cn(buttonVariants({ size: "lg" }), "h-12 bg-white px-6 text-base font-bold text-ocean-deep hover:bg-white/90")}
            >
              প্রোডাক্ট দেখুন <ArrowRight />
            </Link>
            <a
              href={whatsappLink("আসসালামু আলাইকুম, আমি পুল/ওয়াটার সলিউশন সম্পর্কে জানতে চাই।")}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ size: "lg" }), "h-12 bg-whatsapp px-6 text-base font-bold text-white hover:bg-whatsapp/90")}
            >
              <WhatsAppIcon className="size-5" /> WhatsApp-এ মেসেজ দিন
            </a>
          </div>
          <ul className="mt-8 flex flex-wrap gap-2 font-bangla text-sm">
            {clientTypes.map((c) => (
              <li key={c} className="rounded-sm bg-white/10 px-2.5 py-1 text-white/90">
                {c}
              </li>
            ))}
          </ul>
        </div>

        <div className="rounded-lg border border-white/15 bg-white/10 p-6 backdrop-blur-md md:p-8">
          <p className="text-sm font-bold tracking-widest text-aqua uppercase">Why MM Swimming</p>
          <ul className="mt-4 space-y-4">
            {highlights.map((h) => (
              <li key={h.title} className="flex gap-3">
                <BadgeCheck className="mt-0.5 size-5 shrink-0 text-aqua" />
                <span>
                  <span className="block font-bangla text-lg font-semibold">{h.title}</span>
                  <span className="block font-bangla text-sm text-white/70">{h.text}</span>
                </span>
              </li>
            ))}
          </ul>
          <a
            href={site.phoneHref}
            className="mt-6 flex items-center gap-3 rounded-md bg-white p-3 text-ocean-deep transition-colors hover:bg-secondary"
          >
            <span className="grid size-10 place-items-center rounded-full bg-ocean text-white">
              <Phone className="size-5" />
            </span>
            <span>
              <span className="block font-bangla text-xs text-muted-foreground">কল করুন</span>
              <span className="block text-lg font-extrabold">{site.phone}</span>
            </span>
          </a>
        </div>
      </div>
      <svg
        className="absolute bottom-0 left-0 h-12 w-full text-background md:h-16"
        viewBox="0 0 1440 80"
        preserveAspectRatio="none"
        aria-hidden="true"
      >
        <path
          fill="currentColor"
          d="M0 48c120-20 240-30 360-18s240 40 360 38 240-34 360-40 240 14 360 26v26H0z"
        />
      </svg>
    </section>
  );
}

function Services() {
  return (
    <section id="services" className="scroll-mt-28 bg-background" aria-labelledby="services-heading">
      <div className="mx-auto max-w-7xl px-4 py-14 md:py-20">
        <div className="mx-auto max-w-2xl text-center">
          <p className="text-sm font-bold tracking-widest text-ocean uppercase">Our Services</p>
          <h2 id="services-heading" className="mt-1 text-2xl font-extrabold text-ocean-deep md:text-3xl">
            এক ছাদের নিচে সম্পূর্ণ ওয়াটার সলিউশন
          </h2>
          <p className="mt-3 font-bangla text-muted-foreground">
            ডিজাইন ও নির্মাণ থেকে শুরু করে কেমিক্যাল সাপ্লাই ও রক্ষণাবেক্ষণ পর্যন্ত সব সেবা।
          </p>
        </div>
        <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
          {services.map((s) => (
            <li
              key={s.title}
              className="group rounded-md border bg-card p-3.5 transition-colors hover:border-ocean/40 hover:bg-secondary/40 sm:p-5"
            >
              <span className="grid size-10 place-items-center rounded-md bg-secondary text-ocean transition-colors group-hover:bg-ocean group-hover:text-white sm:size-12">
                <ServiceIcon name={s.icon} className="size-5 sm:size-6" />
              </span>
              <h3 className="mt-3 text-sm leading-snug font-bold text-ocean-deep sm:mt-4 sm:text-base">{s.title}</h3>
              <p className="mt-1 font-bangla text-xs font-semibold text-ocean sm:text-sm">{s.titleBn}</p>
              <p className="mt-2 hidden font-bangla text-sm leading-relaxed text-muted-foreground sm:block">{s.text}</p>
            </li>
          ))}
        </ul>
      </div>
    </section>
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
          className="rounded-full border bg-card px-3.5 py-1.5 text-sm font-semibold text-ocean-deep hover:border-ocean hover:text-ocean"
        >
          {c.name} <span className="text-muted-foreground">({c.productCount})</span>
        </Link>
      ))}
    </nav>
  );
}

async function FeaturedProducts() {
  await connection();
  const products = await getFeaturedProducts(8);
  return <ProductGrid products={products} />;
}

function WhyUs() {
  return (
    <section className="border-y bg-secondary/50" aria-labelledby="why-heading">
      <div className="mx-auto max-w-7xl px-4 py-14 md:py-16">
        <h2 id="why-heading" className="text-center text-2xl font-extrabold text-ocean-deep md:text-3xl">
          কেন আমাদের বেছে নেবেন?
        </h2>
        <ul className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {highlights.map((h, i) => {
            const Icon = highlightIcons[i];
            return (
              <li key={h.title} className="text-center">
                <span className="mx-auto grid size-14 place-items-center rounded-full bg-ocean text-white">
                  <Icon className="size-6" />
                </span>
                <h3 className="mt-4 font-bangla text-lg font-bold text-ocean-deep">{h.title}</h3>
                <p className="mt-1 font-bangla text-sm text-muted-foreground">{h.text}</p>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}

function ContactCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 md:py-20">
      <div className="bg-water relative overflow-hidden rounded-lg px-6 py-10 text-white md:px-12 md:py-14">
        <div className="caustics absolute inset-0" aria-hidden="true" />
        <div className="relative flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
          <div>
            <h2 className="font-bangla text-2xl font-bold md:text-3xl">আপনার প্রজেক্ট নিয়ে কথা বলুন</h2>
            <p className="mt-2 max-w-xl font-bangla text-white/80">
              সুইমিং পুল, ফোয়ারা, WTP/RO প্লান্ট বা ওয়াটারপ্রুফিং — যেকোনো প্রজেক্টের জন্য আজই যোগাযোগ করুন।
            </p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link
              href="/contact"
              className={cn(buttonVariants({ size: "lg" }), "h-12 bg-aqua px-5 font-bangla text-base font-bold text-ocean-deep hover:bg-aqua/90")}
            >
              ফ্রি কোটেশন নিন <ArrowRight />
            </Link>
            <a
              href={site.phoneHref}
              className={cn(buttonVariants({ size: "lg" }), "h-12 bg-white px-5 text-base font-bold text-ocean-deep hover:bg-white/90")}
            >
              <Phone /> {site.phone}
            </a>
            <a
              href={whatsappLink()}
              target="_blank"
              rel="noopener noreferrer"
              className={cn(buttonVariants({ size: "lg" }), "h-12 bg-whatsapp px-5 text-base font-bold text-white hover:bg-whatsapp/90")}
            >
              <WhatsAppIcon className="size-5" /> WhatsApp
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
