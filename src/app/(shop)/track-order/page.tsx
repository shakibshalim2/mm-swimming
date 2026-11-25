import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHero } from "@/components/shop/page-hero";
import { TrackOrderForm } from "@/components/shop/track-order-form";
import { site } from "@/config/site";
import { PageFaq } from "@/components/shop/faq/faq-section";

export const metadata: Metadata = {
  title: "Track Order",
  description: `${site.name} - অর্ডার নম্বর ও মোবাইল নম্বর দিয়ে আপনার অর্ডারের অবস্থা দেখুন।`,
  alternates: { canonical: "/track-order" },
};

export default function TrackOrderPage() {
  return (
    <>
      <PageHero
        crumb="Track Order"
        title="অর্ডার ট্র্যাক করুন"
        subtitle="অর্ডার নম্বর (যেমন MM261123-1234) ও অর্ডারের সময় দেওয়া মোবাইল নম্বর দিন।"
      />
      <div className="mx-auto max-w-3xl px-4 py-10 md:py-14">
        <TrackOrderForm />
      </div>
      <Suspense fallback={null}>
        <PageFaq ids={["delivery","returns"]} />
      </Suspense>
    </>
  );
}
