"use client";

import { useState } from "react";
import Link from "next/link";
import { Menu, Phone } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { site, whatsappLink } from "@/config/site";
import { WhatsAppIcon } from "./icons";

export function MobileMenu({ links }: { links: { href: string; label: string }[] }) {
  const [open, setOpen] = useState(false);
  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger
        className="grid size-10 place-items-center rounded-md border text-ocean-deep md:hidden"
        aria-label="Open menu"
      >
        <Menu className="size-5" />
      </SheetTrigger>
      <SheetContent side="left" className="w-72">
        <SheetHeader>
          <SheetTitle>Menu</SheetTitle>
        </SheetHeader>
        <nav className="flex flex-col px-2" aria-label="Mobile">
          {links.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              onClick={() => setOpen(false)}
              className="rounded-md px-3 py-2.5 font-semibold text-ocean-deep hover:bg-secondary"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <div className="mt-auto space-y-2 border-t p-4 text-sm">
          <a href={site.phoneHref} className="flex items-center gap-2 font-semibold text-ocean-deep">
            <Phone className="size-4" /> {site.phone}
          </a>
          <a
            href={whatsappLink()}
            target="_blank"
            rel="noopener noreferrer"
            className="flex items-center gap-2 font-semibold text-whatsapp"
          >
            <WhatsAppIcon className="size-4" /> WhatsApp
          </a>
        </div>
      </SheetContent>
    </Sheet>
  );
}
