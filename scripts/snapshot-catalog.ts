/**
 * One-time snapshot of the reference store's public catalog.
 *
 * Saves categories, products, delivery locations and product images
 * (converted to WebP) into prisma/data/, so the seed script can load them
 * into the database without contacting the reference site again.
 *
 * Run: npm run catalog:snapshot
 */
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import sharp from "sharp";

const BASE = "https://waterplayco.pathao.shop";
const STOREFRONT_ID = "4965F5F999";
const OUT_DIR = path.join(process.cwd(), "prisma", "data");
const IMG_DIR = path.join(OUT_DIR, "images");

const HEADERS = {
  "X-Storefront-ID": STOREFRONT_ID,
  "User-Agent":
    "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/130.0 Safari/537.36",
  Accept: "application/json, text/html",
};

const BRAND_FROM = /Water\s*Play\s*Co\.?/gi;
const BRAND_TO = "MM Swimming Pool Engineering";

type ApiCategory = {
  id: number;
  name: string;
  children?: ApiCategory[];
};
type ApiListProduct = { hash_id: string };
type ApiProduct = {
  hash_id: string;
  name: string;
  base_price: number;
  discounted_price: number | null;
  thumbnail_urls: { serial: number; url: string }[];
  description?: string;
  short_description?: string;
  in_stock: boolean;
  is_featured: boolean;
  has_variant: boolean;
  quantity: number;
  weight?: number;
  attributes?: { id: number; name: string; options: { id: number; name: string }[] }[];
  variants?: {
    id: number;
    sku?: string;
    name: string;
    status: string;
    base_price: number;
    discounted_price: number | null;
    image_url?: string | null;
    in_stock: boolean;
    attribute_combination?: Record<string, string>;
    available_quantity?: number;
  }[];
};

async function getJson<T>(url: string): Promise<T> {
  for (let attempt = 1; attempt <= 3; attempt++) {
    const res = await fetch(url, { headers: HEADERS });
    if (res.ok) return (await res.json()) as T;
    if (attempt === 3) throw new Error(`${res.status} for ${url}`);
    await new Promise((r) => setTimeout(r, 1000 * attempt));
  }
  throw new Error("unreachable");
}

async function listProductCodes(params: Record<string, string> = {}) {
  const codes: string[] = [];
  for (let page = 1; page < 100; page++) {
    const qs = new URLSearchParams({ ...params, page: String(page) });
    const { data } = await getJson<{
      data: { products: ApiListProduct[]; total: number; page_size: number };
    }>(`${BASE}/api/sf/v1/search?${qs}`);
    codes.push(...data.products.map((p) => p.hash_id));
    if (data.products.length === 0 || codes.length >= data.total) break;
  }
  return codes;
}

/** Pulls `const checkoutSettings = {...};` out of the storefront HTML. */
async function fetchLocations() {
  const html = await (await fetch(BASE, { headers: HEADERS })).text();
  const start = html.indexOf("const checkoutSettings = ");
  if (start === -1) throw new Error("checkoutSettings not found in page HTML");
  const jsonStart = html.indexOf("{", start);
  let depth = 0;
  let end = jsonStart;
  let inString = false;
  for (let i = jsonStart; i < html.length; i++) {
    const ch = html[i];
    if (inString) {
      if (ch === "\\") i++;
      else if (ch === '"') inString = false;
      continue;
    }
    if (ch === '"') inString = true;
    else if (ch === "{") depth++;
    else if (ch === "}" && --depth === 0) {
      end = i + 1;
      break;
    }
  }
  const settings = JSON.parse(html.slice(jsonStart, end)) as {
    cities: {
      id: number;
      name: string;
      zones: { id: number; name: string; areas: { id: number; name: string }[] }[];
    }[];
  } & Record<string, unknown>;
  console.log("checkoutSettings keys:", Object.keys(settings).join(", "));
  return settings.cities.map((c) => ({
    id: c.id,
    name: c.name.trim(),
    zones: c.zones.map((z) => ({
      id: z.id,
      name: z.name.trim(),
      areas: z.areas.map((a) => ({ id: a.id, name: a.name.trim() })),
    })),
  }));
}

async function saveImage(url: string, fileName: string) {
  const res = await fetch(url, { headers: { "User-Agent": HEADERS["User-Agent"] } });
  if (!res.ok) throw new Error(`${res.status} for image ${url}`);
  const input = Buffer.from(await res.arrayBuffer());
  await sharp(input)
    .rotate()
    .resize(1200, 1200, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 82 })
    .toFile(path.join(IMG_DIR, fileName));
}

function rebrand(text: string | undefined | null) {
  return (text ?? "").replace(BRAND_FROM, BRAND_TO).trim();
}

async function main() {
  await mkdir(IMG_DIR, { recursive: true });

  // Categories (two levels: parent -> children)
  const { data: catTree } = await getJson<{ data: ApiCategory[] }>(
    `${BASE}/api/sf/v1/categories`,
  );
  const categories: { sourceId: number; name: string; parentSourceId: number | null }[] = [];
  const leafIds: number[] = [];
  for (const parent of catTree) {
    categories.push({ sourceId: parent.id, name: parent.name, parentSourceId: null });
    for (const child of parent.children ?? []) {
      categories.push({ sourceId: child.id, name: child.name, parentSourceId: parent.id });
      leafIds.push(child.id);
    }
    if (!parent.children?.length) leafIds.push(parent.id);
  }
  console.log(`Categories: ${categories.length}`);

  // Which leaf category each product belongs to
  const categoryOf = new Map<string, number>();
  for (const id of leafIds) {
    for (const code of await listProductCodes({ category_id: String(id) })) {
      categoryOf.set(code, id);
    }
  }

  // All products, in the order the store shows them
  const codes = await listProductCodes();
  console.log(`Products: ${codes.length}`);

  const products = [];
  for (const [index, code] of codes.entries()) {
    const { data: p } = await getJson<{ data: ApiProduct }>(
      `${BASE}/api/sf/v1/products/${code}`,
    );
    const images: string[] = [];
    const fileForUrl = new Map<string, string>();
    const sorted = [...p.thumbnail_urls].sort((a, b) => a.serial - b.serial);
    for (const [i, img] of sorted.entries()) {
      const fileName = `${code.toLowerCase()}-${i + 1}.webp`;
      await saveImage(img.url, fileName);
      images.push(fileName);
      fileForUrl.set(img.url, fileName);
    }

    const salePrice =
      p.discounted_price && p.discounted_price < p.base_price ? p.discounted_price : null;

    const variants = [];
    if (p.has_variant && p.variants?.length) {
      if ((p.attributes?.length ?? 0) > 1) {
        console.warn(`  ! ${code} has ${p.attributes!.length} option groups`);
      }
      for (const [vi, v] of p.variants.filter((v) => v.status === "Active").entries()) {
        let image: string | null = null;
        if (v.image_url) {
          image = fileForUrl.get(v.image_url) ?? null;
          if (!image) {
            image = `${code.toLowerCase()}-v${v.id}.webp`;
            await saveImage(v.image_url, image);
            fileForUrl.set(v.image_url, image);
          }
        }
        const combo = v.attribute_combination ?? {};
        const label = Object.values(combo).join(" / ") || v.name;
        variants.push({
          name: label.trim(),
          sku: v.sku?.trim() || null,
          price: v.base_price,
          salePrice:
            v.discounted_price && v.discounted_price < v.base_price ? v.discounted_price : null,
          stock: v.available_quantity ?? 0,
          inStock: v.in_stock,
          image,
          sortOrder: vi,
        });
      }
    }

    products.push({
      code,
      name: p.name.trim(),
      shortDescription: rebrand(p.short_description) || null,
      description: rebrand(p.description),
      price: p.base_price,
      salePrice,
      stock: p.quantity ?? 0,
      inStock: p.in_stock,
      isFeatured: p.is_featured,
      weight: p.weight ?? null,
      categorySourceId: categoryOf.get(code) ?? null,
      sortOrder: index,
      images,
      variants,
    });
    console.log(
      `  ${index + 1}/${codes.length} ${p.name.slice(0, 55)} (${images.length} img, ${variants.length} var)`,
    );
  }

  const cities = await fetchLocations();
  const zoneCount = cities.reduce((n, c) => n + c.zones.length, 0);
  const areaCount = cities.reduce(
    (n, c) => n + c.zones.reduce((m, z) => m + z.areas.length, 0),
    0,
  );
  console.log(`Locations: ${cities.length} cities, ${zoneCount} zones, ${areaCount} areas`);

  await writeFile(
    path.join(OUT_DIR, "catalog.json"),
    JSON.stringify({ snapshotAt: new Date().toISOString(), categories, products }, null, 2),
  );
  await writeFile(path.join(OUT_DIR, "locations.json"), JSON.stringify(cities));
  console.log("Saved to prisma/data/");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
