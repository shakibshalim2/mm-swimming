import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { POLICY_PAGES, type PolicySlug } from "@/config/default-pages";
import { mergeGallery, type GallerySlot } from "@/config/home-gallery";
import { site } from "@/config/site";
import { prisma } from "@/lib/db";
import { getSettings, TAGS } from "@/lib/catalog";

export type PolicyPage = {
  slug: PolicySlug;
  label: string;
  title: string;
  description: string;
  content: string;
  enabled: boolean;
  updatedAt: Date | null;
  /** True while the built-in text is shown (admin hasn't saved this page yet). */
  isDefault: boolean;
};

/** All policy pages: the admin's saved version, or the built-in default. */
export async function getPolicyPages(): Promise<PolicyPage[]> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.pages);
  const rows = await prisma.page.findMany();
  return POLICY_PAGES.map((d) => {
    const row = rows.find((r) => r.slug === d.slug);
    return {
      ...d,
      title: row?.title ?? d.title,
      content: row?.content ?? d.content,
      enabled: row?.enabled ?? true,
      updatedAt: row?.updatedAt ?? null,
      isDefault: !row,
    };
  });
}

export async function getPolicyPage(slug: PolicySlug): Promise<PolicyPage> {
  const page = (await getPolicyPages()).find((p) => p.slug === slug);
  if (!page) throw new Error(`Unknown policy page: ${slug}`);
  return page;
}

/** Replaces {phone}, {inside} and {outside} with live values. */
export async function fillPlaceholders(text: string): Promise<string> {
  const s = await getSettings();
  return text
    .replaceAll("{phone}", site.phone)
    .replaceAll("{inside}", s.deliveryFeeInsideDhaka.toLocaleString("en-IN"))
    .replaceAll("{outside}", s.deliveryFeeOutsideDhaka.toLocaleString("en-IN"));
}

/** Home page photo grid (Admin → Pages & Photos), merged over the built-in photos. */
export async function getHomeGallery(): Promise<GallerySlot[]> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.pages);
  const s = await prisma.siteSetting.findUnique({ where: { id: 1 }, select: { homeGallery: true } });
  return mergeGallery(s?.homeGallery);
}

/** Active customer reviews for the home page (Admin → Testimonials). */
export async function getTestimonials() {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.pages);
  return prisma.testimonial.findMany({
    where: { isActive: true },
    orderBy: [{ sortOrder: "asc" }, { id: "desc" }],
    take: 12,
    select: { id: true, name: true, place: true, text: true, rating: true, photo: true },
  });
}
