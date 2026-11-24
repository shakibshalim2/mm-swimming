import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { prisma } from "@/lib/db";
import { effectivePrice } from "@/lib/format";

/** Cache tags. Admin actions call updateTag() with these after edits. */
export const TAGS = {
  products: "products",
  categories: "categories",
  settings: "settings",
  locations: "locations",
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
  };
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
  cacheTag(TAGS.products);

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
    products: cards.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE),
    total,
    page,
    pageCount,
  };
}

export async function getFeaturedProducts(limit = 8): Promise<ProductCardData[]> {
  "use cache";
  cacheLife("hours");
  cacheTag(TAGS.products);

  const rows = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: [{ isFeatured: "desc" }, { sortOrder: "asc" }, { id: "asc" }],
    take: limit,
    select: cardSelect,
  });
  return rows.map(toCard);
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
  images: string[];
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
  cacheTag(TAGS.products);

  const p = await prisma.product.findFirst({
    where: { slug, isActive: true },
    include: {
      images: { orderBy: { sortOrder: "asc" } },
      variants: { orderBy: { sortOrder: "asc" } },
      category: { select: { id: true, name: true, slug: true } },
    },
  });
  if (!p) return null;
  return {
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
  cacheTag(TAGS.products);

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
  return rows.map(toCard);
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
