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
      .replace(/\n{3,}/g, "\n\n")
      .trim()
  );
}

const clean = (s: string | null) => (s == null ? s : cleanText(s));

async function fixCatalog() {
  const file = path.join(process.cwd(), "prisma", "data", "catalog.json");
  const catalog = JSON.parse(await readFile(file, "utf8"));
  let changed = 0;
  for (const p of catalog.products) {
    const d = clean(p.description), s = clean(p.shortDescription);
    if (d !== p.description || s !== p.shortDescription) changed++;
    p.description = d;
    p.shortDescription = s;
  }
  await writeFile(file, JSON.stringify(catalog, null, 2) + "\n");
  console.log(`catalog.json: ${changed} products cleaned`);
}

async function fixDatabase() {
  const { PrismaPg } = await import("@prisma/adapter-pg");
  const { PrismaClient } = await import("../src/generated/prisma/client");
  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: process.env.DATABASE_URL! }) });
  try {
    const products = await prisma.product.findMany({ select: { id: true, description: true, shortDescription: true } });
    let changed = 0;
    for (const p of products) {
      const d = cleanText(p.description), s = clean(p.shortDescription);
      if (d === p.description && s === p.shortDescription) continue;
      await prisma.product.update({ where: { id: p.id }, data: { description: d, shortDescription: s } });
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
