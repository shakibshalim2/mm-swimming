import { Suspense } from "react";
import { WhatsAppIcon } from "@/components/shop/icons";
import { AllFaqs } from "@/components/shop/faq/faq-section";
import { site, whatsappLink } from "@/config/site";

export function HomeFaq() {
  return (
    <section id="faq" className="scroll-mt-28 border-t" aria-labelledby="home-faq-heading">
      <div className="mx-auto max-w-7xl px-4 py-14 md:py-20">
        <div className="mb-10 flex flex-col gap-4 md:flex-row md:items-end md:justify-between">
          <div className="max-w-2xl">
            <h2 id="home-faq-heading" className="font-display text-3xl font-bold text-ocean-deep md:text-4xl">
              সাধারণ প্রশ্ন ও উত্তর
            </h2>
            <p className="mt-3 font-bangla text-lg text-muted-foreground">
              অর্ডার, ডেলিভারি, পুল তৈরি ও পানির যত্ন নিয়ে যা সবচেয়ে বেশি জানতে চাওয়া হয়।
            </p>
          </div>
          <a
            href={whatsappLink("আসসালামু আলাইকুম, আমার একটি প্রশ্ন আছে।")}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-2 font-semibold text-ocean hover:underline"
          >
            <WhatsAppIcon className="size-5 text-whatsapp" /> উত্তর না পেলে WhatsApp করুন: {site.phone}
          </a>
        </div>
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-muted" />}>
          <AllFaqs />
        </Suspense>
      </div>
    </section>
  );
}
