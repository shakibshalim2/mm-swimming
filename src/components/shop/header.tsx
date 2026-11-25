import { Suspense } from "react";
import Link from "next/link";
import { connection } from "next/server";
import { PackageSearch, Phone, UserRound } from "lucide-react";
import { site } from "@/config/site";
import { getCategories } from "@/lib/catalog";
import { shopCategories } from "@/lib/catalog-filters";
import { Logo } from "./logo";
import { SearchBox } from "./search-box";
import { CartButton } from "./cart-button";
import { WishlistLink } from "./wishlist-button";
import { MobileMenu } from "./mobile-menu";
import { NavLinks, NavList } from "./nav-links";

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

/** Phone menu: fixed links live in MobileMenu; categories come from admin → Categories. */
async function MobileNav() {
  await connection();
  const cats = shopCategories(await getCategories());
  return <MobileMenu categories={cats.map((c) => ({ href: `/products?category=${c.slug}`, label: c.name, count: c.productCount }))} />;
}

async function DesktopNav() {
  return <NavLinks links={await navLinks()} />;
}

export function Header() {
  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur supports-backdrop-filter:bg-white/85">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-2.5 md:gap-6 md:py-3">
        <Suspense fallback={<MobileMenu categories={[]} />}>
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
            <span className="grid size-10 place-items-center rounded-full bg-shallow text-ocean">
              <Phone className="size-4" />
            </span>
            <span className="leading-tight">
              <span className="block text-[0.7rem] text-muted-foreground">Call us</span>
              <span className="block font-bold text-ocean-deep">{site.phone}</span>
            </span>
          </a>
          <span className="hidden sm:block">
            <WishlistLink />
          </span>
          <Link href="/account" aria-label="আমার অ্যাকাউন্ট" title="আমার অ্যাকাউন্ট" className="grid size-10 place-items-center rounded-full bg-shallow text-ocean transition-colors hover:bg-ocean hover:text-white">
            <UserRound className="size-[18px]" />
          </Link>
          <CartButton />
        </div>
      </div>
      <div className="px-4 pb-2.5 md:hidden">
        <SearchBox id="search-mobile" />
      </div>
      <div className="hidden border-t md:block">
        <div className="mx-auto flex max-w-7xl items-center justify-between gap-4 px-1">
          <nav aria-label="Main" className="min-w-0">
            <Suspense fallback={<NavList links={staticLinks} pathname={null} />}>
              <DesktopNav />
            </Suspense>
          </nav>
          <div className="flex shrink-0 items-center gap-1 pr-3">
            <Link href="/track-order" className="hidden items-center gap-1.5 rounded-full px-3 py-1.5 text-sm font-semibold text-ocean-deep hover:bg-shallow lg:flex">
              <PackageSearch className="size-4 text-ocean" /> Track Order
            </Link>
            <Link href="/contact" className="rounded-full bg-ocean px-4 py-1.5 font-bangla text-sm font-semibold text-white transition-colors hover:bg-ocean-deep">
              ফ্রি কোটেশন
            </Link>
          </div>
        </div>
      </div>
      <div className="waterline" aria-hidden="true" />
    </header>
  );
}
