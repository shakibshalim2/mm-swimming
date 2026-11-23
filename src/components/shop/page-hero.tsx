import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

/** Title band used at the top of content pages (About, Contact, policies…). */
export function PageHero({ title, subtitle, crumb }: { title: string; subtitle?: ReactNode; crumb: string }) {
  return (
    <section className="bg-water relative overflow-hidden text-white">
      <div className="caustics absolute inset-0" aria-hidden="true" />
      <div className="relative mx-auto max-w-7xl px-4 py-10 md:py-14">
        <nav aria-label="Breadcrumb" className="flex items-center gap-1 text-xs text-white/70">
          <Link href="/" className="hover:text-white">Home</Link>
          <ChevronRight className="size-3" />
          <span className="text-white">{crumb}</span>
        </nav>
        <h1 className="mt-3 font-bangla text-3xl font-bold md:text-4xl">{title}</h1>
        {subtitle && <p className="mt-3 max-w-2xl font-bangla text-white/80">{subtitle}</p>}
      </div>
    </section>
  );
}

/** Readable column for policy text. */
export function LegalBody({ updated, children }: { updated: string; children: ReactNode }) {
  return (
    <div className="mx-auto max-w-3xl px-4 py-10 md:py-14">
      <p className="mb-6 text-sm text-muted-foreground">সর্বশেষ আপডেট: {updated}</p>
      <div className="space-y-8 font-bangla leading-relaxed text-foreground/85 [&_h2]:mb-3 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:text-ocean-deep [&_li]:ml-5 [&_li]:list-disc [&_li]:pl-1 [&_ul]:space-y-1.5">
        {children}
      </div>
    </div>
  );
}
