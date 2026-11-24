import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { Phone } from "lucide-react";
import { site } from "@/config/site";
import { getCategories } from "@/lib/catalog";
import { shopCategories } from "@/lib/catalog-filters";
import { Logo } from "./logo";
import { SearchBox } from "./search-box";
import { CartButton } from "./cart-button";
import { MobileMenu } from "./mobile-menu";

type NavLink = { href: string; label: string };

const startLinks: NavLink[] = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
];
const endLinks: NavLink[] = [
  { href: "/#services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];
const staticLinks = [...startLinks, ...endLinks];

/** Menu links with the shop's categories (from admin → Categories) in the middle. */
async function navLinks(): Promise<NavLink[]> {
  await connection();
  const cats = shopCategories(await getCategories()).slice(0, 3);
  return [...startLinks, ...cats.map((c) => ({ href: `/products?category=${c.slug}`, label: c.name })), ...endLinks];
}

const trackLink = { href: "/track-order", label: "Track Order" };

async function MobileNav() {
  return <MobileMenu links={[...(await navLinks()), trackLink]} />;
}

function DesktopLinks({ links }: { links: NavLink[] }) {
  return (
    <ul className="mx-auto flex max-w-7xl items-center gap-1 overflow-x-auto px-4 text-sm font-semibold whitespace-nowrap">
      {links.map((l) => (
        <li key={l.href}>
          <Link
            href={l.href}
            className="inline-block border-b-2 border-transparent px-3 py-2.5 text-ocean-deep transition-colors hover:border-ocean hover:text-ocean"
          >
            {l.label}
          </Link>
        </li>
      ))}
    </ul>
  );
}

async function DesktopNav() {
  return <DesktopLinks links={await navLinks()} />;
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur supports-backdrop-filter:bg-white/85">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 md:gap-6 md:py-3">
        <Suspense fallback={<MobileMenu links={[...staticLinks, trackLink]} />}>
          <MobileNav />
        </Suspense>
        <Logo />
        <div className="hidden flex-1 md:block">
          <SearchBox id="search-desktop" />
        </div>
        <div className="ml-auto flex items-center gap-2 md:ml-0">
          <a
            href={site.phoneHref}
            className="hidden items-center gap-2 text-sm lg:flex"
            aria-label={`Call ${site.phone}`}
          >
            <span className="grid size-9 place-items-center rounded-full bg-secondary text-ocean">
              <Phone className="size-4" />
            </span>
            <span className="leading-tight">
              <span className="block text-[0.7rem] text-muted-foreground">Call us</span>
              <span className="block font-bold text-ocean-deep">{site.phone}</span>
            </span>
          </a>
          <CartButton />
        </div>
      </div>
      <div className="px-4 pb-2.5 md:hidden">
        <SearchBox id="search-mobile" />
      </div>
      <nav className="hidden border-t md:block" aria-label="Main">
        <Suspense fallback={<DesktopLinks links={staticLinks} />}>
          <DesktopNav />
        </Suspense>
      </nav>
    </header>
  );
}
