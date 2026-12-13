import "server-only";
import { site } from "@/config/site";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db";
import { effectivePrice } from "@/lib/format";
import { isPlatformUrl, parseSocialLinks, type SocialLink } from "@/config/social";

/** Cache tags. Admin actions call updateTag() with these after edits. */
export const TAGS = {
  pages: "pages",
  products: "products",
  categories: "categories",
  settings: "settings",
  locations: "locations",
  reviews: "reviews",
} as const;

export type ProductCardData = {
  id: number;
  slug: string;
  name: string;
  price: number;
  salePrice: number | null;
  image: string | null;
  inStock: boolean;
  hasVariants: boolean;
  categoryName: string | null;
  /** Pieces sold (cancelled/returned orders not counted) */
  sold: number;
  /** Approved reviews */
  reviewCount: number;
  rating: number | null;
};

export type CategoryData = {
  id: number;
  name: string;
  slug: string;
  parentId: number | null;
  productCount: number;
};

export type ProductSort = "default" | "price-asc" | "price-desc" | "name";

export type ProductFilters = {
  q?: string;
  category?: string;
  min?: number;
  max?: number;
  sort?: ProductSort;
  page?: number;
};

export const PAGE_SIZE = 24;

const cardSelect = {
  id: true,
  slug: true,
  name: true,
  price: true,
  salePrice: true,
  inStock: true,
  images: { select: { url: true }, orderBy: { sortOrder: "asc" }, take: 1 },
  category: { select: { name: true } },
  _count: { select: { variants: true } },
} as const;

type CardRow = {
  id: number;
  slug: string;
  name: string;
  price: number;
  salePrice: number | null;
  inStock: boolean;
  images: { url: string }[];
  category: { name: string } | null;
  _count: { variants: number };
};

function toCard(p: CardRow): ProductCardData {
  return {
    id: p.id,
    slug: p.slug,
    name: p.name,
    price: p.price,
    salePrice: p.salePrice,
    image: p.images[0]?.url ?? null,
    inStock: p.inStock,
    hasVariants: p._count.variants > 0,
    categoryName: p.category?.name ?? null,
    sold: 0,
    reviewCount: 0,
    rating: null,
  };
}

/** Sold pieces and approved review stats for a set of products. */
export async function productStats(ids: number[]): Promise<Map<number, { sold: number; reviewCount: number; rating: number | null }>> {
  const out = new Map<number, { sold: number; reviewCount: number; rating: number | null }>();
  if (!ids.length) return out;
  const [sold, reviews] = await Promise.all([
    prisma.orderItem.groupBy({
      by: ["productId"],
      where: { productId: { in: ids }, order: { status: { notIn: ["CANCELLED", "RETURNED"] } } },
      _sum: { quantity: true },
    }),
    prisma.productReview.groupBy({ by: ["productId"], where: { productId: { in: ids }, status: "APPROVED" }, _count: true, _avg: { rating: true } }),
  ]);
  for (const id of ids) out.set(id, { sold: 0, reviewCount: 0, rating: null });
  for (const r of sold) if (r.productId) out.get(r.productId)!.sold = r._sum.quantity ?? 0;
  for (const r of reviews) {
    const o = out.get(r.productId)!;
    o.reviewCount = r._count;
    o.rating = r._avg.rating ? Math.round(r._avg.rating * 10) / 10 : null;
  }
  return out;
}

async function withStats(cards: ProductCardData[]): Promise<ProductCardData[]> {
  const stats = await productStats(cards.map((c) => c.id));
  return cards.map((c) => ({ ...c, ...stats.get(c.id) }));
}

export async function getCategories(): Promise<CategoryData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.categories, TAGS.products);

  const rows = await prisma.category.findMany({
    orderBy: [{ sortOrder: "asc" }, { name: "asc" }],
    include: { _count: { select: { products: { where: { isActive: true } } } } },
  });
  const direct = new Map(rows.map((r) => [r.id, r._count.products]));
  return rows.map((r) => ({
    id: r.id,
    name: r.name,
    slug: r.slug,
    parentId: r.parentId,
    // Parent categories also count their children's products
    productCount:
      (direct.get(r.id) ?? 0) +
      rows.filter((c) => c.parentId === r.id).reduce((n, c) => n + (direct.get(c.id) ?? 0), 0),
  }));
}

export async function getProducts(filters: ProductFilters) {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.reviews);

  let categoryIds: number[] | undefined;
  if (filters.category) {
    const cat = await prisma.category.findUnique({
      where: { slug: filters.category },
      select: { id: true, children: { select: { id: true } } },
    });
    categoryIds = cat ? [cat.id, ...cat.children.map((c) => c.id)] : [-1];
  }

  const q = filters.q?.trim();
  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      ...(categoryIds ? { categoryId: { in: categoryIds } } : {}),
      ...(q
        ? {
            OR: [
              { name: { contains: q, mode: "insensitive" } },
              { sku: { contains: q, mode: "insensitive" } },
              { shortDescription: { contains: q, mode: "insensitive" } },
              { category: { name: { contains: q, mode: "insensitive" } } },
            ],
          }
        : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    select: cardSelect,
  });

  // The catalog is small, so price filtering and sorting happen here
  let cards = rows.map(toCard);
  const { min, max } = filters;
  if (min !== undefined) cards = cards.filter((c) => effectivePrice(c) >= min);
  if (max !== undefined) cards = cards.filter((c) => effectivePrice(c) <= max);
  if (filters.sort === "price-asc") cards.sort((a, b) => effectivePrice(a) - effectivePrice(b));
  if (filters.sort === "price-desc") cards.sort((a, b) => effectivePrice(b) - effectivePrice(a));
  if (filters.sort === "name") cards.sort((a, b) => a.name.localeCompare(b.name));

  const total = cards.length;
  const pageCount = Math.max(1, Math.ceil(total / PAGE_SIZE));
  const page = Math.min(Math.max(1, filters.page ?? 1), pageCount);
  return {
    products: await withStats(cards.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE)),
    total,
    page,
    pageCount,
  };
}

export async function getFeaturedProducts(limit = 8): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.reviews);

  const rows = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { id: "asc" }],
    take: limit,
    select: cardSelect,
  });
  return withStats(rows.map(toCard));
}

export type ProductDetail = {
  id: number;
  slug: string;
  sku: string | null;
  name: string;
  shortDescription: string | null;
  description: string;
  price: number;
  salePrice: number | null;
  inStock: boolean;
  stock: number;
  images: string[];
  videoUrl: string | null;
  seoTitle: string | null;
  seoDescription: string | null;
  datasheetUrl: string | null;
  sold: number;
  reviewCount: number;
  rating: number | null;
  variants: {
    id: number;
    name: string;
    price: number;
    salePrice: number | null;
    inStock: boolean;
    imageUrl: string | null;
  }[];
  category: { id: number; name: string; slug: string } | null;
};

export async function getProductBySlug(slug: string): Promise<ProductDetail | null> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.reviews);

  const p = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { sortOrder: "asc" } },
      category: { select: { id: true, name: true, slug: true } },
    },
  });
  if (!p) return null;
  const stats = (await productStats([p.id])).get(p.id)!;
  return {
    ...stats,
    stock: p.stock,
    videoUrl: p.videoUrl,
    seoTitle: p.seoTitle,
    seoDescription: p.seoDescription,
    datasheetUrl: p.datasheetUrl,
    id: p.id,
    slug: p.slug,
    sku: p.sku,
    name: p.name,
    shortDescription: p.shortDescription,
    description: p.description,
    price: p.price,
    salePrice: p.salePrice,
    inStock: p.inStock,
    images: p.images.map((i) => i.url),
    variants: p.variants.map((v) => ({
      id: v.id,
      name: v.name,
      price: v.price,
      salePrice: v.salePrice,
      inStock: v.inStock,
      imageUrl: v.imageUrl,
    })),
    category: p.category,
  };
}

export async function getRelatedProducts(
  productId: number,
  categoryId: number | null,
  limit = 4,
): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products, TAGS.reviews);

  const rows = await prisma.product.findMany({
    where: {
      isActive: true,
      id: { not: productId },
      ...(categoryId ? { categoryId } : {}),
    },
    orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
    take: limit,
    select: cardSelect,
  });
  return withStats(rows.map(toCard));
}

export type PublicSettings = {
  deliveryFeeInsideDhaka: number;
  deliveryFeeOutsideDhaka: number;
  announcement: string | null;
  metaPixelId: string | null;
  gtmId: string | null;
  contactEmail: string | null;
  facebookUrl: string | null;
  officeAddress: string | null;
  /** AI chat bubble: a DeepSeek key is saved and the admin switched it on. */
  aiChat: boolean;
  /** Help/chat bubble on the website at all (Admin → Website chat) */
  chatEnabled: boolean;
  chatGreeting: string | null;
  /** WhatsApp number for the chat bubble, digits with 880… */
  chatWhatsapp: string;
  /** Extra facts for the AI assistant */
  chatExtraInfo: string | null;
  /** Social media links the admin switched on (Admin → Settings). */
  socials: SocialLink[];
  /** Checkout: personal bKash Send Money next to cash on delivery */
  bkashEnabled: boolean;
  bkashNumber: string | null;
  /** e.g. "১–২ দিন" */
  deliveryTimeInside: string;
  deliveryTimeOutside: string;
};

export async function getSettings(): Promise<PublicSettings> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.settings);

  const s = await prisma.siteSetting.findUnique({ where: { id: 1 } });
  return {
    deliveryFeeInsideDhaka: s?.deliveryFeeInsideDhaka ?? 80,
    deliveryFeeOutsideDhaka: s?.deliveryFeeOutsideDhaka ?? 150,
    announcement: s?.announcement ?? null,
    metaPixelId: s?.metaPixelId ?? null,
    gtmId: s?.gtmId ?? null,
    contactEmail: s?.contactEmail ?? null,
    facebookUrl: s?.facebookUrl ?? null,
    officeAddress: s?.officeAddress ?? null,
    aiChat: !!s?.aiEnabled && !!s?.deepseekApiKeyEnc,
    chatEnabled: s?.chatEnabled ?? true,
    chatGreeting: s?.chatGreeting || null,
    chatWhatsapp: s?.chatWhatsapp || site.whatsappNumber,
    chatExtraInfo: s?.chatExtraInfo || null,
    socials: parseSocialLinks(s?.socialLinks, s?.facebookUrl).filter((l) => l.enabled && isPlatformUrl(l.platform, l.url)),
    bkashEnabled: !!s?.bkashEnabled && !!s?.bkashNumber,
    bkashNumber: s?.bkashNumber ?? null,
    deliveryTimeInside: s?.deliveryTimeInside || "১–২ দিন",
    deliveryTimeOutside: s?.deliveryTimeOutside || "২–৪ দিন",
  };
}

export type LocationOption = { id: number; name: string };

export async function getCities(): Promise<(LocationOption & { insideDhaka: boolean })[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.locations);
  return prisma.city.findMany({
    orderBy: { name: "asc" },
    select: { id: true, name: true, insideDhaka: true },
  });
}

export async function getZones(cityId: number): Promise<LocationOption[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.locations);
  return prisma.zone.findMany({
    where: { cityId },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

export async function getAreas(zoneId: number): Promise<LocationOption[]> {
  "use cache";
  cacheLife("max");
  cacheTag(TAGS.locations);
  return prisma.area.findMany({
    where: { zoneId },
    orderBy: { name: "asc" },
    select: { id: true, name: true },
  });
}

/** Current card data for saved (wishlist) products, in the given order. Hidden products are left out. */
export async function getCardsByIds(ids: number[]): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("minutes");
  cacheTag(TAGS.products, TAGS.reviews);
  if (!ids.length) return [];
  const rows = await prisma.product.findMany({ where: { id: { in: ids }, isActive: true }, select: cardSelect });
  const byId = new Map(rows.map((r) => [r.id, toCard(r)]));
  return withStats(ids.flatMap((id) => byId.get(id) ?? []));
}

/** Delivery time shown on product cards and pages (Admin → Settings). */
export async function getDeliveryTime(): Promise<{ inside: string; outside: string }> {
  const s = await getSettings();
  return { inside: s.deliveryTimeInside, outside: s.deliveryTimeOutside };
}

export type PublicReview = { id: number; name: string; rating: number; text: string; reply: string | null; date: string };

/** Approved reviews for the product page, plus how many of each star (5 → 1). */
export async function getProductReviews(productId: number): Promise<{ items: PublicReview[]; stars: number[] }> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.reviews);
  const [rows, dist] = await Promise.all([
    prisma.productReview.findMany({
      where: { productId, status: "APPROVED" },
      orderBy: { createdAt: "desc" },
      take: 30,
      select: { id: true, rating: true, text: true, reply: true, createdAt: true, customer: { select: { name: true } } },
    }),
    prisma.productReview.groupBy({ by: ["rating"], where: { productId, status: "APPROVED" }, _count: true }),
  ]);
  return {
    // Only the first name is shown publicly
    items: rows.map((r) => ({ id: r.id, name: r.customer.name.trim().split(/\s+/)[0] || "Customer", rating: r.rating, text: r.text, reply: r.reply, date: r.createdAt.toISOString() })),
    stars: [5, 4, 3, 2, 1].map((n) => dist.find((d) => d.rating === n)?._count ?? 0),
  };
}

/**
 * "Customers also add" at checkout: in-stock, single-option products from the same categories
 * (and sister categories) as the cart, topped up with featured products. Never what's already in the cart.
 */
export async function getCheckoutSuggestions(cartIds: number[], limit = 4): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);
  if (!cartIds.length) return [];
  const inCart = await prisma.product.findMany({ where: { id: { in: cartIds } }, select: { categoryId: true, category: { select: { parentId: true } } } });
  const catIds = [...new Set(inCart.flatMap((p) => (p.categoryId ? [p.categoryId] : [])))];
  const parents = [...new Set(inCart.flatMap((p) => (p.category?.parentId ? [p.category.parentId] : [])))];
  const base = { isActive: true, inStock: true, id: { notIn: cartIds }, variants: { none: {} } };
  const related = catIds.length
    ? await prisma.product.findMany({
        where: { ...base, OR: [{ categoryId: { in: catIds } }, ...(parents.length ? [{ category: { parentId: { in: parents } } }] : [])] },
        orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { id: "asc" }],
        take: limit,
        select: cardSelect,
      })
    : [];
  const more =
    related.length < limit
      ? await prisma.product.findMany({
          where: { ...base, id: { notIn: [...cartIds, ...related.map((r) => r.id)] }, isFeatured: true },
          orderBy: [{ sortOrder: "asc" }, { id: "asc" }],
          take: limit - related.length,
          select: cardSelect,
        })
      : [];
  return [...related, ...more].map(toCard);
}
