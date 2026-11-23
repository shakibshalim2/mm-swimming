/**
 * Seeds the database. Safe to run more than once:
 * existing products, categories, settings and admins are left untouched.
 *
 * Run: npm run db:seed
 */
import "dotenv/config";
import { copyFile, mkdir, readFile } from "node:fs/promises";
import path from "node:path";
import bcrypt from "bcryptjs";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../src/generated/prisma/client";
import { slugify } from "../src/lib/slug";
import { uploadRoot, uploadUrl } from "../src/lib/storage";

const prisma = new PrismaClient({
  adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }),
});

const DATA_DIR = path.join(process.cwd(), "prisma", "data");

type Catalog = {
  categories: { sourceId: number; name: string; parentSourceId: number | null }[];
  products: {
    code: string;
    name: string;
    shortDescription: string | null;
    description: string;
    price: number;
    salePrice: number | null;
    stock: number;
    inStock: boolean;
    isFeatured: boolean;
    weight: number | null;
    categorySourceId: number | null;
    sortOrder: number;
    images: string[];
    variants: {
      name: string;
      sku: string | null;
      price: number;
      salePrice: number | null;
      stock: number;
      inStock: boolean;
      image: string | null;
      sortOrder: number;
    }[];
  }[];
};

type Locations = {
  id: number;
  name: string;
  zones: { id: number; name: string; areas: { id: number; name: string }[] }[];
}[];

async function uniqueSlug(base: string) {
  let slug = base;
  for (let n = 2; await prisma.product.findUnique({ where: { slug } }); n++) {
    slug = `${base}-${n}`;
  }
  return slug;
}

async function seedCatalog() {
  const catalog = JSON.parse(
    await readFile(path.join(DATA_DIR, "catalog.json"), "utf8"),
  ) as Catalog;

  // Categories (parents first)
  const categoryId = new Map<number, number>();
  const ordered = [...catalog.categories].sort(
    (a, b) => Number(a.parentSourceId !== null) - Number(b.parentSourceId !== null),
  );
  for (const [i, c] of ordered.entries()) {
    const slug = slugify(c.name);
    const parentId = c.parentSourceId ? categoryId.get(c.parentSourceId) ?? null : null;
    const row = await prisma.category.upsert({
      where: { slug },
      update: {},
      create: { name: c.name, slug, parentId, sortOrder: i },
    });
    categoryId.set(c.sourceId, row.id);
  }

  // Product images go to the upload folder
  const productDir = path.join(uploadRoot(), "products");
  await mkdir(productDir, { recursive: true });
  const copyImage = async (file: string) => {
    await copyFile(path.join(DATA_DIR, "images", file), path.join(productDir, file));
    return uploadUrl(`products/${file}`);
  };

  let created = 0;
  for (const p of catalog.products) {
    if (await prisma.product.findUnique({ where: { sku: p.code } })) continue;

    const imageUrls = [];
    for (const file of p.images) imageUrls.push(await copyImage(file));

    const variants = [];
    for (const v of p.variants) {
      variants.push({
        name: v.name,
        sku: v.sku,
        price: v.price,
        salePrice: v.salePrice,
        stock: v.stock,
        inStock: v.inStock,
        imageUrl: v.image ? await copyImage(v.image) : null,
        sortOrder: v.sortOrder,
      });
    }

    await prisma.product.create({
      data: {
        sku: p.code,
        name: p.name.replace(/\s+/g, " ").trim(),
        slug: await uniqueSlug(slugify(p.name)),
        shortDescription: p.shortDescription,
        description: p.description,
        price: p.price,
        salePrice: p.salePrice,
        stock: p.stock,
        inStock: p.inStock,
        isFeatured: p.isFeatured,
        weight: p.weight,
        sortOrder: p.sortOrder,
        categoryId: p.categorySourceId ? categoryId.get(p.categorySourceId) ?? null : null,
        images: { create: imageUrls.map((url, i) => ({ url, sortOrder: i })) },
        variants: { create: variants },
      },
    });
    created++;
  }
  console.log(`Products: ${created} created, ${catalog.products.length - created} already existed`);
}

async function seedLocations() {
  if ((await prisma.city.count()) > 0) {
    console.log("Locations: already loaded");
    return;
  }
  const cities = JSON.parse(
    await readFile(path.join(DATA_DIR, "locations.json"), "utf8"),
  ) as Locations;

  await prisma.city.createMany({
    data: cities.map((c) => ({ id: c.id, name: c.name, insideDhaka: c.name === "Dhaka" })),
  });
  await prisma.zone.createMany({
    data: cities.flatMap((c) => c.zones.map((z) => ({ id: z.id, name: z.name, cityId: c.id }))),
    skipDuplicates: true,
  });
  const areas = cities.flatMap((c) =>
    c.zones.flatMap((z) => z.areas.map((a) => ({ id: a.id, name: a.name, zoneId: z.id }))),
  );
  for (let i = 0; i < areas.length; i += 5000) {
    await prisma.area.createMany({ data: areas.slice(i, i + 5000), skipDuplicates: true });
  }
  console.log(`Locations: ${cities.length} cities, ${areas.length} areas`);
}

async function seedSettingsAndAdmin() {
  await prisma.siteSetting.upsert({ where: { id: 1 }, update: {}, create: { id: 1 } });

  const email = process.env.ADMIN_EMAIL?.trim().toLowerCase();
  const password = process.env.ADMIN_PASSWORD;
  if (!email || !password) {
    console.log("Admin: ADMIN_EMAIL / ADMIN_PASSWORD not set, skipped");
    return;
  }
  if (await prisma.adminUser.findUnique({ where: { email } })) {
    console.log(`Admin: ${email} already exists`);
    return;
  }
  await prisma.adminUser.create({
    data: { email, name: "Admin", passwordHash: await bcrypt.hash(password, 12) },
  });
  console.log(`Admin: created ${email}`);
}

async function main() {
  await seedCatalog();
  await seedLocations();
  await seedSettingsAndAdmin();
}

main()
  .catch((err) => {
    console.error(err);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
