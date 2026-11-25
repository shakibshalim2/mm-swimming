import Link from "next/link";
import { Phone } from "lucide-react";
import { WhatsAppIcon } from "@/components/shop/icons";
import { buttonVariants } from "@/components/ui/button";
import { clientTypes, site, whatsappLink } from "@/config/site";
import { cn } from "@/lib/utils";

const delay = (ms: number) => ({ "--d": `${ms}ms` }) as React.CSSProperties;

/** Home hero: pool water with drifting floor light, text rises in once. */
export function Hero() {
  return (
    <section className="bg-water relative isolate overflow-hidden text-white">
      <div className="caustics" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 pt-14 pb-16 sm:pt-20 sm:pb-24 lg:pt-28 lg:pb-32">
        <p className="rise font-bangla text-base text-white/85 sm:text-lg" style={delay(0)}>
          {site.name}
        </p>
        <h1
          className="rise font-display mt-3 max-w-4xl text-[2.1rem] leading-[1.15] font-bold text-balance sm:text-5xl lg:text-[4rem]"
          style={delay(90)}
        >
          {site.tagline}
        </h1>
        <p className="rise mt-5 max-w-2xl font-bangla text-lg leading-relaxed text-white/90" style={delay(180)}>
          {site.description}
        </p>

        <div className="rise mt-8 flex flex-col gap-3 sm:flex-row sm:flex-wrap" style={delay(270)}>
          <Link
            href="/products"
            className={cn(buttonVariants({ size: "lg" }), "h-12 bg-white px-6 text-base font-bold text-ocean-deep hover:bg-shallow")}
          >
            প্রোডাক্ট দেখুন
          </Link>
          <a
            href={whatsappLink("আসসালামু আলাইকুম, আমি পুল/ওয়াটার সলিউশন সম্পর্কে জানতে চাই।")}
            target="_blank"
            rel="noopener noreferrer"
            className={cn(buttonVariants({ size: "lg" }), "h-12 bg-whatsapp px-6 text-base font-bold text-white hover:bg-whatsapp/90")}
          >
            <WhatsAppIcon className="size-5" /> WhatsApp-এ মেসেজ দিন
          </a>
          <a
            href={site.phoneHref}
            className={cn(
              buttonVariants({ size: "lg" }),
              "h-12 border-white/40 bg-transparent px-6 text-base font-bold text-white hover:bg-white/10",
            )}
          >
            <Phone /> {site.phone}
          </a>
        </div>

        <p className="rise mt-10 font-bangla text-sm text-white/80 sm:text-base" style={delay(360)}>
          যাদের জন্য কাজ করি: {clientTypes.join(", ")}
        </p>
      </div>
    </section>
  );
}
