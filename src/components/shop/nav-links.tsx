"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

type Links = { href: string; label: string }[];

/** Desktop menu; the current page gets an aqua underline. */
export function NavLinks({ links }: { links: Links }) {
  return <NavList links={links} pathname={usePathname()} />;
}

/** The menu itself without reading the URL — safe as a Suspense fallback in the static shell. */
export function NavList({ links, pathname }: { links: Links; pathname: string | null }) {
  return (
    <ul className="flex min-w-0 items-center gap-1 overflow-x-auto font-semibold whitespace-nowrap">
      {links.map((l) => {
        const active = l.href === pathname;
        return (
          <li key={l.href}>
            <Link
              href={l.href}
              aria-current={active ? "page" : undefined}
              className={cn(
                "relative inline-block px-3 py-3 text-[0.95rem] text-ocean-deep transition-colors hover:text-ocean",
                "after:absolute after:inset-x-3 after:bottom-1.5 after:h-[3px] after:origin-left after:scale-x-0 after:rounded-full after:bg-aqua after:transition-transform after:duration-300 hover:after:scale-x-100",
                active && "text-ocean after:scale-x-100",
              )}
            >
              {l.label}
            </Link>
          </li>
        );
      })}
    </ul>
  );
}
