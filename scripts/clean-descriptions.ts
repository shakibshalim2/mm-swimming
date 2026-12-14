/**
 * Removes leftovers of AI-written product texts: source markers like "([emauxgroup.com][1])",
 * the "[1]: https://..." source list, and links to other shops' websites.
 * The rest of each description is kept as it is.
 *
 * Seed data:      npx tsx scripts/clean-descriptions.ts --catalog
 * Live database:  npx tsx scripts/clean-descriptions.ts --db
 */
import "dotenv/config";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";

export function cleanText(text: string): string {
  return (
    text
      // "([emauxgroup.com][1])" and "([Pool & Hot Tub Alliance][2])"
      .replace(/\s*\(\[[^\]]+\]\[\d+\]\)/g, "")
      // "[1]: https://... "title"" source list lines
      .replace(/^\[\d+\]:\s*https?:\/\/.*$/gm, "")
      // Markdown links to other shops, e.g. [MM Swimming Pool Engineering](https://www.waterplaybd.com?...)
      .replace(/\[([^\]]*)\]\(https?:\/\/(?:www\.)?(?:waterplaybd\.com|qrbangladeshswimmingpoolstore\.com)[^)]*\)/g, "")
      // Manufacturer brand names: the shop sells under its own name only
      .replace(/^\s*[*-]\s*\*\*Brand:\*\*\s*Emaux\s*$/gm, "")
      .replace(/Emaux-এর vacuum head range-এ/g, "এই vacuum head-এ")
      .replace(/\bEmaux\s+/g, "")
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

const clean = (s: string | null) => (s == null ? s : cleanText(s));

/** Drops manufacturer-brand segments from a product name, e.g. "Nylon Brush | ... | Emaux Brand". */
export const cleanName = (name: string) =>
  name
    .split("|")
    .map((part) => part.trim())
    .filter((part) => part && !/emaux/i.test(part))
    .join(" | ");

async function fixCatalog() {
  const file = path.join(process.cwd(), "prisma", "data", "catalog.json");
  const catalog = JSON.parse(await readFile(file, "utf8"));
  let changed = 0;
  for (const p of catalog.products) {
    const d = clean(p.description), s = clean(p.shortDescription), n = cleanName(p.name);
    if (d !== p.description || s !== p.shortDescription || n !== p.name) changed++;
    p.name = n;
    p.description = d;
    p.shortDescription = s;
  }
  await writeFile(file, JSON.stringify(catalog, null, 2) + "\n");
  console.log(`catalog.json: ${changed} products cleaned`);
}

async function fixDatabase() {
  const { PrismaPg } = await import("@prisma/adapter-pg");
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const { slugify } = await import("../src/lib/slug");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    const products = await prisma.product.findMany({ select: { id: true, name: true, slug: true, description: true, shortDescription: true } });
    let changed = 0;
    for (const p of products) {
      const d = cleanText(p.description), s = clean(p.shortDescription), n = cleanName(p.name);
      if (d === p.description && s === p.shortDescription && n === p.name) continue;
      let slug = p.slug;
      if (/emaux/i.test(slug)) {
        const base = slugify(n);
        slug = base;
        for (let i = 2; await prisma.product.findFirst({ where: { slug, NOT: { id: p.id } } }); i++) slug = `${base}-${i}`;
      }
      await prisma.product.update({ where: { id: p.id }, data: { name: n, slug, description: d, shortDescription: s } });
      if (slug !== p.slug) console.log(`  link changed: /products/${p.slug} -> /products/${slug}`);
      changed++;
    }
    console.log(`database: ${changed} of ${products.length} products cleaned`);
  } finally {
    await prisma.$disconnect();
  }
}

async function main() {
  const args = process.argv.slice(2);
  if (args.includes("--catalog")) await fixCatalog();
  if (args.includes("--db")) await fixDatabase();
  if (!args.includes("--catalog") && !args.includes("--db")) console.log("Pass --catalog and/or --db");
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
