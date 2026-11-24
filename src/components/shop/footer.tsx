import { Suspense } from "react";
import Link from "next/link";
import { cacheLife } from "next/cache";
import { connection } from "next/server";
import { Mail, MapPin, Phone } from "lucide-react";
import { services, site, whatsappLink } from "@/config/site";
import { getCategories, getSettings } from "@/lib/catalog";
import { shopCategories } from "@/lib/catalog-filters";
import { Logo } from "./logo";
import { FacebookIcon, WhatsAppIcon } from "./icons";

async function CurrentYear() {
  "use cache";
  cacheLife("days");
  return new Date().getFullYear();
}

const iconLink = "grid size-9 place-items-center rounded-full bg-white/10 hover:bg-white/20";

/** Facebook link from admin Settings (falls back to the config file). */
async function FacebookLink() {
  await connection();
  const url = (await getSettings()).facebookUrl || site.facebookUrl;
  if (!url) return null;
  return (
    <a href={url} target="_blank" rel="noopener noreferrer" className={iconLink} aria-label="Facebook">
      <FacebookIcon className="size-4" />
    </a>
  );
}

/** Shop categories from admin → Categories. */
async function CategoryItems() {
  await connection();
  const cats = shopCategories(await getCategories()).slice(0, 4);
  return cats.map((c) => (
    <li key={c.id}>
      <Link href={`/products?category=${c.slug}`} className="hover:text-aqua">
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
    <footer className="mt-auto bg-ocean-deep text-white/80">
      <div className="mx-auto grid max-w-7xl grid-cols-2 gap-x-6 gap-y-8 px-4 py-10 md:gap-10 md:py-12 lg:grid-cols-[1.4fr_1fr_1fr_1fr_1.2fr]">
        <div className="col-span-2 space-y-4 lg:col-span-1">
          <Logo inverted />
          <p className="font-bangla text-sm leading-relaxed">{site.description}</p>
          <div className="flex gap-2">
            <Suspense fallback={null}>
              <FacebookLink />
            </Suspense>
            <a href={whatsappLink()} target="_blank" rel="noopener noreferrer" className={iconLink} aria-label="WhatsApp">
              <WhatsAppIcon className="size-4" />
            </a>
            <a href={site.phoneHref} className={iconLink} aria-label="Call us">
              <Phone className="size-4" />
            </a>
          </div>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <h2 className="mb-4 text-sm font-bold tracking-wider text-white uppercase">Services</h2>
          <ul className="space-y-2 text-sm">
            {services.slice(0, 6).map((s) => (
              <li key={s.title}>
                <Link href="/#services" className="hover:text-aqua">
                  {s.title}
                </Link>
              </li>
            ))}
          </ul>
        </div>

        <div>
          <h2 className="mb-4 text-sm font-bold tracking-wider text-white uppercase">Shop</h2>
          <ul className="space-y-2 text-sm">
            <li><Link href="/products" className="hover:text-aqua">All Products</Link></li>
            <Suspense fallback={null}>
              <CategoryItems />
            </Suspense>
            <li><Link href="/track-order" className="hover:text-aqua">Track Order</Link></li>
            <li><Link href="/checkout" className="hover:text-aqua">Checkout</Link></li>
          </ul>
        </div>

        <div>
          <h2 className="mb-4 text-sm font-bold tracking-wider text-white uppercase">Company</h2>
          <ul className="space-y-2 text-sm">
            <li><Link href="/about" className="hover:text-aqua">About Us</Link></li>
            <li><Link href="/contact" className="hover:text-aqua">Contact / Get a Quote</Link></li>
            <li><Link href="/return-policy" className="hover:text-aqua">Return & Refund Policy</Link></li>
            <li><Link href="/privacy-policy" className="hover:text-aqua">Privacy Policy</Link></li>
            <li><Link href="/terms" className="hover:text-aqua">Terms & Conditions</Link></li>
          </ul>
        </div>

        <div className="col-span-2 sm:col-span-1">
          <h2 className="mb-4 text-sm font-bold tracking-wider text-white uppercase">Contact</h2>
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
          © <CurrentYear /> {site.name}. All rights reserved.
        </p>
      </div>
    </footer>
  );
}
