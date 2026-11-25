import type { Metadata } from "next";
import { site } from "@/config/site";

/** Absolute URL on the live domain (NEXT_PUBLIC_SITE_URL). */
export const absoluteUrl = (path: string) => new URL(path, site.url).toString();

/** Next.js replaces (not merges) openGraph per page, so every page spreads these shared fields. */
export const baseOpenGraph = {
  type: "website",
  siteName: site.name,
  locale: "bn_BD",
  title: site.name,
  description: site.seoDescription,
  images: [
    {
      url: "/og-image.jpg",
      width: 1200,
      height: 630,
      alt: "MM Swimming Pool Engineering: swimming pool, wave pool, fountain and water solutions in Bangladesh",
    },
  ],
} satisfies Metadata["openGraph"];
