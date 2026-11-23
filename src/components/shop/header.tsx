import Link from "next/link";
import { Phone } from "lucide-react";
import { site } from "@/config/site";
import { Logo } from "./logo";
import { SearchBox } from "./search-box";
import { CartButton } from "./cart-button";
import { MobileMenu } from "./mobile-menu";

export const navLinks = [
  { href: "/", label: "Home" },
  { href: "/products", label: "Products" },
  { href: "/products?category=swimming-accessories", label: "Pool Accessories" },
  { href: "/products?category=water-purifiers", label: "Water Purifiers" },
  { href: "/#services", label: "Services" },
  { href: "/about", label: "About" },
  { href: "/contact", label: "Contact" },
];

export function Header() {
  return (
    <header className="sticky top-0 z-40 border-b bg-white/95 backdrop-blur supports-backdrop-filter:bg-white/85">
      <div className="mx-auto flex max-w-7xl items-center gap-3 px-4 py-3 md:gap-6">
        <MobileMenu links={[...navLinks, { href: "/track-order", label: "Track Order" }]} />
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
      <div className="px-4 pb-3 md:hidden">
        <SearchBox id="search-mobile" />
      </div>
      <nav className="hidden border-t md:block" aria-label="Main">
        <ul className="mx-auto flex max-w-7xl items-center gap-1 px-4 text-sm font-semibold">
          {navLinks.map((l) => (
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
      </nav>
    </header>
  );
}
