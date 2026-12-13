/**
 * Home page "যে ধরনের কাজ করি" photo grid: six fixed slots (the grid layout is designed for six).
 * Admin → Pages & Photos can replace each photo, title and line; until then these defaults show.
 * Default photos: Pexels (free licence).
 */
export type GallerySlot = { slot: number; image: string; title: string; text: string };

export const DEFAULT_GALLERY: GallerySlot[] = [
  { slot: 0, image: "/images/pool-aerial.webp", title: "সুইমিং পুল ডিজাইন ও নির্মাণ", text: "মাপ, আকার, টাইলস ও ফিল্টারেশন: শুরু থেকে হস্তান্তর পর্যন্ত" },
  { slot: 1, image: "/images/pool-hotel.webp", title: "হোটেল ও রিসোর্ট পুল", text: "বড় পুল, ব্যালান্সিং ট্যাংক ও আন্ডারওয়াটার লাইট" },
  { slot: 2, image: "/images/pool-home.webp", title: "বাসা-বাড়ির পুল", text: "বাগান বা উঠানে পরিবারের জন্য" },
  { slot: 3, image: "/images/fountain-night.webp", title: "LED ও মিউজিক্যাল ফোয়ারা", text: "প্লাজা, পার্ক ও রিসোর্টের জন্য" },
  { slot: 4, image: "/images/water-filter.webp", title: "WTP / RO প্লান্ট", text: "নিরাপদ পানির জন্য ফিল্টার ও পিউরিফায়ার" },
  { slot: 5, image: "/images/pool-rooftop.webp", title: "রুফটপ পুল", text: "ওয়াটারপ্রুফিং ও লাইটিংসহ" },
];

/** Where each slot sits in the grid (wide / tall tiles). */
export const SLOT_LAYOUT = [
  "col-span-2 aspect-[16/10] lg:aspect-auto",
  "col-span-2 aspect-[4/3] sm:col-span-1 sm:aspect-square lg:row-span-2 lg:aspect-auto",
  "aspect-square lg:aspect-[4/3]",
  "aspect-square lg:aspect-[4/3]",
  "aspect-square lg:aspect-[4/3]",
  "aspect-square lg:col-span-2 lg:aspect-auto",
];

/** Recommended photo shape per slot, shown to the admin. */
export const SLOT_HINT = ["চওড়া ছবি (16:10)", "লম্বা ছবি (3:4)", "চারকোনা/চওড়া", "চারকোনা/চওড়া", "চারকোনা/চওড়া", "চওড়া ছবি"];
export const SLOT_HINT_EN = ["Wide photo (16:10)", "Tall photo (3:4)", "Square/wide", "Square/wide", "Square/wide", "Wide photo"];

/** Saved JSON merged over the defaults; only our own image paths are accepted. */
export function mergeGallery(raw: unknown): GallerySlot[] {
  const saved = Array.isArray(raw) ? raw : [];
  return DEFAULT_GALLERY.map((d) => {
    const r = saved.find((x) => x && typeof x === "object" && (x as GallerySlot).slot === d.slot) as Partial<GallerySlot> | undefined;
    const image = typeof r?.image === "string" && /^\/(uploads|images)\/[\w./-]+$/.test(r.image) ? r.image : d.image;
    return {
      slot: d.slot,
      image,
      title: typeof r?.title === "string" && r.title.trim() ? r.title : d.title,
      text: typeof r?.text === "string" ? r.text : d.text,
    };
  });
}
