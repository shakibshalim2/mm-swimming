import { Suspense } from "react";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { Mail, MapPin, Phone } from "lucide-react";
import { services, site, whatsappLink } from "@/config/site";
import { getCategories, getSettings } from "@/lib/catalog";
import { SocialLinks } from "./social-links";
import { shopCategories } from "@/lib/catalog-filters";
import { getPolicyPages } from "@/lib/pages";
import { Logo } from "./logo";
import { WhatsAppIcon } from "./icons";

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

/** Policy pages switched on in Admin → Pages & Photos. */
async function PolicyLinks() {
  await connection();
  return (await getPolicyPages())
    .filter((p) => p.enabled)
    .map((p) => (
      <li key={p.slug}>
        <Link href={`/${p.slug}`} className="inline-block py-1 hover:text-aqua">
          {p.label}
        </Link>
      </li>
    ));
}

/** Shop categories from admin → Categories. */
async function CategoryItems() {
  await connection();
  const cats = shopCategories(await getCategories()).slice(0, 4);
  return cats.map((c) => (
    <li key={c.id}>
      <Link href={`/products?category=${c.slug}`} className="inline-block py-1 hover:text-aqua">
        {c.name}
      </Link>
    </li>
  ));
}

/** Email and office address from admin Settings. */
async function ContactDetails() {
  await connection();
  const s = await getSettings();
  const email = s.contactEmail || site.email;
  return (
    <>
      {email && (
        <li>
          <a href={`mailto:${email}`} className="flex items-center gap-2.5 break-all hover:text-aqua">
            <Mail className="size-4 shrink-0 text-aqua" /> {email}
          </a>
        </li>
      )}
      <li className="flex items-start gap-2.5">
        <MapPin className="mt-0.5 size-4 shrink-0 text-aqua" /> <span className="font-bangla">{s.officeAddress || site.address}</span>
      </li>
    </>
  );
}

export function Footer() {
  return (
    <footer className="bg-water-deep mt-auto text-white/80">
      <div className="waterline" aria-hidden="true" />
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 md:gap-10 md:py-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]">
        <div className="col-span-2 space-y-4 lg:col-span-1">
          <Logo inverted />
          <p className="font-bangla text-sm leading-relaxed">{site.description}</p>
          <Suspense fallback={null}>
            <SocialLinks />
          </Suspense>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <h2 className="mb-4 text-base font-semibold text-white">Services</h2>
          <ul className="space-y-1 text-sm">
            {services.slice(0, 6).map((s) => (
              <li key={s.title}>
                <Link href="/#services" className="inline-block py-1 hover:text-aqua">
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-4 text-base font-semibold text-white">Shop</h2>
          <ul className="space-y-1 text-sm">
            <li><Link href="/products" className="inline-block py-1 hover:text-aqua">All Products</Link></li>
            <Suspense fallback={null}>
              <CategoryItems />
            </Suspense>
            <li><Link href="/track-order" className="inline-block py-1 hover:text-aqua">Track Order</Link></li>
            <li><Link href="/checkout" className="inline-block py-1 hover:text-aqua">Checkout</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="mb-4 text-base font-semibold text-white">Company</h2>
          <ul className="space-y-1 text-sm">
            <li><Link href="/about" className="inline-block py-1 hover:text-aqua">About Us</Link></li>
            <li><Link href="/contact" className="inline-block py-1 hover:text-aqua">Contact / Get a Quote</Link></li>
            <li><Link href="/#faq" className="inline-block py-1 hover:text-aqua">FAQ</Link></li>
            <li><Link href="/#pool-calculator" className="inline-block py-1 hover:text-aqua">Pool Calculator</Link></li>
            <Suspense fallback={null}>
              <PolicyLinks />
            </Suspense>
          </ul>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <h2 className="mb-4 text-base font-semibold text-white">Contact</h2>
          <ul className="space-y-3 text-sm">
            <li>
              <a href={site.phoneHref} className="flex items-center gap-2.5 hover:text-aqua">
                <Phone className="size-4 shrink-0 text-aqua" /> {site.phone}
              </a>
            </li>
            <li>
              <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 hover:text-aqua">
                <WhatsAppIcon className="size-4 shrink-0 text-aqua" /> WhatsApp: {site.phone}
              </a>
            </li>
            <Suspense
              fallback={
                <li className="flex items-center gap-2.5">
                  <MapPin className="size-4 shrink-0 text-aqua" /> {site.address}
                </li>
              }
            >
              <ContactDetails />
            </Suspense>
          </ul>
        </div>
      </div>
      <div className="border-t border-white/10">
        <p className="mx-auto max-w-7xl px-4 py-4 text-center text-xs text-white/60">
          © <CurrentYear /> {site.name}. All rights reserved.{" "}
          <span className="whitespace-nowrap">
            | Development By <strong className="font-semibold text-white">Doyel Agency Point</strong>
          </span>
        </p>
      </div>
    </footer>
  );
}
