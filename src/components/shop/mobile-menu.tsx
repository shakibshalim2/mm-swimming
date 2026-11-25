"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Calculator, CircleHelp, Heart, House, Info, Menu, MessageSquareText, PackageSearch, Phone, ShoppingBag, UserRound, Wrench, X } from "lucide-react";
import { Sheet, SheetClose, SheetContent, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { site, whatsappLink } from "@/config/site";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "./icons";
import { Logo } from "./logo";

export type MenuCategory = { href: string; label: string; count: number };

const links = [
  { href: "/", label: "Home", icon: House },
  { href: "/products", label: "All Products", icon: ShoppingBag },
  { href: "/#services", label: "Services", icon: Wrench },
  { href: "/#pool-calculator", label: "Pool Calculator", icon: Calculator },
  { href: "/account", label: "আমার অ্যাকাউন্ট", icon: UserRound },
  { href: "/wishlist", label: "উইশলিস্ট", icon: Heart },
  { href: "/track-order", label: "Track Order", icon: PackageSearch },
  { href: "/about", label: "About Us", icon: Info },
  { href: "/#faq", label: "FAQ", icon: CircleHelp },
  { href: "/contact", label: "Contact / Get a Quote", icon: MessageSquareText },
];

const stagger = (i: number) => ({ "--d": `${60 + i * 30}ms` }) as React.CSSProperties;

/** Main links with the current page highlighted. Rendered only inside the open sheet, so the
 *  closed menu (and its Suspense fallback) never reads the URL during prerender. */
function MainLinks() {
  const pathname = usePathname();
  return (
    <ul>
      {links.map((l, i) => {
        const active = l.href === pathname;
        const Icon = l.icon;
        return (
          <li key={l.href} className="rise" style={stagger(i)}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "flex items-center gap-3 rounded-xl px-3 py-3 text-[1.02rem] font-semibold text-ocean-deep transition-colors hover:bg-shallow",
                active && "bg-shallow text-ocean",
              )}
            >
              <span className={cn("grid size-9 place-items-center rounded-lg", active ? "bg-ocean text-white" : "bg-shallow text-ocean")}>
                <Icon className="size-[18px]" />
              </span>
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}

export function MobileMenu({ categories }: { categories: MenuCategory[] }) {
  const [open, setOpen] = useState(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="grid size-10 place-items-center rounded-lg border text-ocean-deep md:hidden" aria-label="Open menu">
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent
        side="left"
        showCloseButton={false}
        className="w-[86vw] max-w-sm gap-0 overflow-y-auto border-r-0 p-0"
        // Any link tap closes the menu
        onClickCapture={(e) => (e.target as HTMLElement).closest("a") && setOpen(false)}
      >
        <div className="bg-water relative isolate overflow-hidden px-4 py-5 text-white">
          <div className="caustics" aria-hidden="true" />
          <div className="relative flex items-start justify-between gap-3">
            <Logo inverted />
            <SheetClose className="grid size-9 place-items-center rounded-full bg-white/15 hover:bg-white/25" aria-label="Close menu">
              <X className="size-5" />
            </SheetClose>
          </div>
          <SheetTitle className="sr-only">Menu</SheetTitle>
        </div>
        <div className="waterline shrink-0" aria-hidden="true" />

        <nav aria-label="Mobile" className="px-3 pt-3">
          <MainLinks />
        </nav>

        {categories.length > 0 && (
          <div className="mt-2 border-t px-4 pt-4">
            <p className="text-sm font-semibold text-muted-foreground">Shop by category</p>
            <ul className="mt-2.5 flex flex-wrap gap-2">
              {categories.map((c) => (
                <li key={c.href}>
                  <Link
                    href={c.href}
                    className="inline-flex items-center gap-1.5 rounded-full border bg-white px-3.5 py-2 text-sm font-semibold text-ocean-deep hover:border-ocean hover:text-ocean"
                  >
                    {c.label} <span className="text-xs text-muted-foreground">{c.count}</span>
                  </Link>
                </li>
              ))}
            </ul>
          </div>
        )}

        <div className="mt-auto grid grid-cols-2 gap-2 border-t bg-muted/60 p-4 pt-4">
          <p className="col-span-2 font-bangla text-sm text-muted-foreground">অর্ডার বা পরামর্শের জন্য</p>
          <a
            href={site.phoneHref}
            className="flex h-12 items-center justify-center gap-2 rounded-lg border border-ocean/30 bg-white font-bold text-ocean-deep"
          >
            <Phone className="size-4" /> কল করুন
          </a>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-12 items-center justify-center gap-2 rounded-lg bg-whatsapp font-bold text-white"
          >
            <WhatsAppIcon className="size-5" /> WhatsApp
          </a>
          <p className="col-span-2 text-center text-sm font-semibold text-ocean-deep">{site.phone}</p>
        </div>
      </SheetContent>
    </Sheet>
  );
}
