import { Suspense } from "react";
import type { Metadata } from "next";
import Image from "next/image";
import Link from "next/link";
import { BadgeCheck, Building2, Cpu, Headset, ShieldCheck, Users } from "lucide-react";
import { PageHero } from "@/components/shop/page-hero";
import { ServiceIcon } from "@/components/shop/service-icon";
import { buttonVariants } from "@/components/ui/button";
import { clientTypes, highlights, services, site } from "@/config/site";
import { cn } from "@/lib/utils";
import { PageFaq } from "@/components/shop/faq/faq-section";

export const metadata: Metadata = {
  title: "About Us",
  description: `${site.name} - সুইমিং পুল, ওয়েভ পুল, ফোয়ারা, WTP/RO প্লান্ট ও ওয়াটারপ্রুফিং সলিউশন।`,
  alternates: { canonical: "/about" },
};

const highlightIcons = [Cpu, Users, ShieldCheck, Headset];

const steps = [
  { title: "পরামর্শ ও সাইট ভিজিট", text: "আপনার প্রয়োজন, জায়গা ও বাজেট বুঝে আমাদের ইঞ্জিনিয়ার সাইট দেখেন।" },
  { title: "ডিজাইন ও কোটেশন", text: "পরিষ্কার ডিজাইন, উপকরণের তালিকা ও খরচের বিস্তারিত হিসাব দেওয়া হয়।" },
  { title: "নির্মাণ ও স্থাপন", text: "দক্ষ টিম মানসম্মত উপকরণ দিয়ে সময়মতো কাজ শেষ করে।" },
  { title: "হস্তান্তর ও বিক্রয়োত্তর সেবা", text: "কাজ বুঝিয়ে দেওয়ার পরও রক্ষণাবেক্ষণ ও সাপোর্ট চালু থাকে।" },
];

export default function AboutPage() {
  return (
    <>
      <PageHero crumb="About" title="আমাদের সম্পর্কে" subtitle={site.tagline} />

      <section className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:py-20 lg:grid-cols-[1.2fr_1fr] lg:items-center">
        <div className="font-bangla">
          <h2 className="font-display text-3xl font-bold text-ocean-deep md:text-4xl">পানি নিয়ে সব কাজ, এক জায়গায়</h2>
          <div className="mt-4 space-y-4 leading-relaxed text-foreground/85">
            <p>
              {site.name} একটি ওয়াটার ও পুল ইঞ্জিনিয়ারিং প্রতিষ্ঠান। আমরা সুইমিং পুল ও ওয়েভ পুল ডিজাইন ও নির্মাণ, ডেকোরেটিভ ফোয়ারা,
              ওয়াটার ট্রিটমেন্ট প্লান্ট (WTP/RO), ওয়াটার পিউরিফায়ার, ওয়াটারপ্রুফিং ও ল্যান্ডস্কেপের কাজ করি।
            </p>
            <p>
              পুলের রক্ষণাবেক্ষণের জন্য প্রয়োজনীয় যন্ত্রপাতি, কেমিক্যাল ও এক্সেসরিজও আমাদের অনলাইন শপে পাওয়া যায়, যা সারা বাংলাদেশে
              ক্যাশ অন ডেলিভারিতে পৌঁছে দেওয়া হয়।
            </p>
          </div>
          <div className="mt-6 flex flex-wrap gap-2">
            {clientTypes.map((c) => (
              <span key={c} className="inline-flex items-center gap-1.5 rounded-full border bg-card px-3 py-1 text-sm font-semibold text-ocean-deep">
                <Building2 className="size-3.5 text-ocean" /> {c}
              </span>
            ))}
          </div>
        </div>
        <div className="grid grid-cols-2 gap-3">
          {highlights.map((h, i) => {
            const Icon = highlightIcons[i];
            return (
              <div key={h.title} className="rounded-lg border bg-card p-5">
                <span className="grid size-11 place-items-center rounded-full bg-ocean text-white">
                  <Icon className="size-5" />
                </span>
                <h3 className="mt-3 font-bangla font-bold text-ocean-deep">{h.title}</h3>
                <p className="mt-1 font-bangla text-sm text-muted-foreground">{h.text}</p>
              </div>
            );
          })}
        </div>
      </section>

      <div className="mx-auto max-w-7xl px-4 pb-14 md:pb-20">
        <div className="relative aspect-[4/3] overflow-hidden rounded-2xl sm:aspect-[21/9]">
          <Image
            src="/images/pool-resort.webp"
            alt="রিসোর্টের সুইমিং পুল"
            fill
            sizes="(max-width: 1280px) 100vw, 1280px"
            className="object-cover object-[center_70%]"
          />
        </div>
      </div>

      <section className="bg-shallow">
        <div className="mx-auto max-w-7xl px-4 py-14 md:py-16">
          <h2 className="text-center font-display text-3xl font-bold text-ocean-deep md:text-4xl">আমরা যেভাবে কাজ করি</h2>
          <ol className="mt-10 grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
            {steps.map((s, i) => (
              <li key={s.title} className="relative rounded-xl bg-white p-5">
                <span className="font-display text-4xl font-bold text-aqua">{i + 1}</span>
                <h3 className="mt-1 font-bangla text-lg font-bold text-ocean-deep">{s.title}</h3>
                <p className="mt-1 font-bangla text-sm text-muted-foreground">{s.text}</p>
              </li>
            ))}
          </ol>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-14 md:py-20">
        <h2 className="text-center font-display text-3xl font-bold text-ocean-deep md:text-4xl">আমাদের সেবাসমূহ</h2>
        <ul className="mt-10 grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
          {services.map((s) => (
            <li key={s.title} className="flex items-start gap-3 rounded-xl bg-white p-4 shadow-[0_0_0_1px_var(--border)]">
              <span className="grid size-10 shrink-0 place-items-center rounded-md bg-secondary text-ocean">
                <ServiceIcon name={s.icon} className="size-5" />
              </span>
              <span>
                <span className="block font-semibold text-ocean-deep">{s.titleBn}</span>
                <span className="block text-xs text-muted-foreground">{s.title}</span>
              </span>
            </li>
          ))}
        </ul>
        <div className="mt-10 flex flex-wrap justify-center gap-3">
          <Link href="/contact" className={cn(buttonVariants({ size: "lg" }), "h-11 px-6 font-bold")}>
            <BadgeCheck /> ফ্রি কোটেশন নিন
          </Link>
          <Link href="/products" className={cn(buttonVariants({ size: "lg", variant: "outline" }), "h-11 px-6 font-bold")}>
            প্রোডাক্ট দেখুন
          </Link>
        </div>
      </section>
      <Suspense fallback={null}>
        <PageFaq ids={["construction","contact"]} />
      </Suspense>
    </>
  );
}
