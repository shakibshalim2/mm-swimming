import type { MetadataRoute } from "next";
import { connection } from "next/server";
import { site } from "@/config/site";
import { getCategories, getProducts } from "@/lib/catalog";
import { getPolicyPages } from "@/lib/pages";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  // Built per request (cached data), so the Docker build doesn't need the database
  await connection();
  const [{ products, pageCount }, categories, policies] = await Promise.all([getProducts({ page: 1 }), getCategories(), getPolicyPages()]);
  const all = [...products];
  for (let page = 2; page <= pageCount; page++) all.push(...(await getProducts({ page })).products);

  const url = (path: string) => new URL(path, site.url).toString();
  return [
    { url: url("/"), changeFrequency: "weekly", priority: 1 },
    { url: url("/products"), changeFrequency: "daily", priority: 0.9 },
    { url: url("/about"), changeFrequency: "monthly", priority: 0.6 },
    { url: url("/contact"), changeFrequency: "monthly", priority: 0.7 },
    { url: url("/track-order"), changeFrequency: "yearly", priority: 0.3 },
    ...policies.filter((p) => p.enabled).map((p) => ({ url: url(`/${p.slug}`), changeFrequency: "yearly" as const, priority: 0.3 })),
    ...categories
      .filter((c) => c.productCount > 0)
      .map((c) => ({ url: url(`/products?category=${c.slug}`), changeFrequency: "weekly" as const, priority: 0.7 })),
    ...all.map((p) => ({
      url: url(`/products/${p.slug}`),
      changeFrequency: "weekly" as const,
      priority: 0.8,
      ...(p.image ? { images: [url(p.image)] } : {}),
    })),
  ];
}
