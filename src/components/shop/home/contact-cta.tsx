import Link from "next/link";
import { Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/shop/icons";
import { buttonVariants } from "@/components/ui/button";
import { site, whatsappLink } from "@/config/site";
import { cn } from "@/lib/utils";

const btn = cn(buttonVariants({ size: "lg" }), "h-12 px-5 text-base font-bold");

export function ContactCta() {
  return (
    <section className="mx-auto max-w-7xl px-4 pb-14 md:pb-20">
      <div className="bg-water relative isolate overflow-hidden rounded-2xl px-6 py-10 text-white md:px-12 md:py-14">
        <div className="caustics" aria-hidden="true" />
        <div className="relative flex flex-col gap-6 lg:flex-row lg:items-center lg:justify-between">
          <div>
            <h2 className="font-display text-3xl font-bold md:text-4xl">আপনার প্রজেক্ট নিয়ে কথা বলুন</h2>
            <p className="mt-2 max-w-xl font-bangla text-lg text-white/90">
              সুইমিং পুল, ফোয়ারা, WTP/RO প্লান্ট বা ওয়াটারপ্রুফিং: যেকোনো প্রজেক্টের জন্য আজই যোগাযোগ করুন।
            </p>
          </div>
          <div className="flex flex-col gap-3 sm:flex-row sm:flex-wrap">
            <Link href="/contact" className={cn(btn, "bg-white font-bangla text-ocean-deep hover:bg-shallow")}>
              ফ্রি কোটেশন নিন
            </Link>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={cn(btn, "bg-whatsapp text-white hover:bg-whatsapp/90")}>
              <WhatsAppIcon className="size-5" /> WhatsApp
            </a>
            <a href={site.phoneHref} className={cn(btn, "border-white/40 bg-transparent text-white hover:bg-white/10")}>
              <Phone /> {site.phone}
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
