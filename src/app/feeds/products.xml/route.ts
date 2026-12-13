import { connection } from "next/server";
import { site } from "@/config/site";
import { prisma } from "@/lib/db";
import { absoluteUrl } from "@/lib/seo";

/**
 * Product feed (RSS 2.0 with Google's g: fields) for Google Merchant Center and Meta / Facebook Catalog.
 * Add https://<domain>/feeds/products.xml as a scheduled feed in both.
 */
const esc = (s: string) => s.replace(/[<>&'"]/g, (c) => ({ "<": "&lt;", ">": "&gt;", "&": "&amp;", "'": "&apos;", '"': "&quot;" })[c]!);
const plain = (s: string) => s.replace(/[#*_`>]+/g, "").replace(/\s+/g, " ").trim();

export async function GET() {
  await connection();
  const products = await prisma.product.findMany({
    where: { isActive: true },
    orderBy: { id: "asc" },
    select: {
      id: true,
      slug: true,
      name: true,
      sku: true,
      shortDescription: true,
      description: true,
      price: true,
      salePrice: true,
      inStock: true,
      stock: true,
      category: { select: { name: true } },
      images: { orderBy: { sortOrder: "asc" }, take: 5, select: { url: true } },
    },
  });

  const items = products
    .filter((p) => p.images.length > 0 && p.price > 0)
    .map((p) => {
      const title = p.name.split("|")[0].trim();
      const description = plain(p.shortDescription || p.description || title).slice(0, 4900);
      const [main, ...extra] = p.images.map((i) => absoluteUrl(i.url));
      const onSale = p.salePrice !== null && p.salePrice > 0 && p.salePrice < p.price;
      return `    <item>
      <g:id>${esc(p.sku || String(p.id))}</g:id>
      <g:title>${esc(title.slice(0, 150))}</g:title>
      <g:description>${esc(description)}</g:description>
      <g:link>${esc(absoluteUrl(`/products/${p.slug}`))}</g:link>
      <g:image_link>${esc(main)}</g:image_link>
${extra.map((u) => `      <g:additional_image_link>${esc(u)}</g:additional_image_link>`).join("\n")}
      <g:availability>${p.inStock && p.stock > 0 ? "in_stock" : "out_of_stock"}</g:availability>
      <g:price>${p.price}.00 BDT</g:price>
${onSale ? `      <g:sale_price>${p.salePrice}.00 BDT</g:sale_price>\n` : ""}      <g:condition>new</g:condition>
      <g:brand>${esc(site.shortName)}</g:brand>
${p.category ? `      <g:product_type>${esc(p.category.name)}</g:product_type>\n` : ""}      <g:identifier_exists>no</g:identifier_exists>
    </item>`;
    });

  const xml = `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0" xmlns:g="http://base.google.com/ns/1.0">
  <channel>
    <title>${esc(site.name)}</title>
    <link>${esc(site.url)}</link>
    <description>${esc(site.seoDescription)}</description>
${items.join("\n")}
  </channel>
</rss>
`;
  return new Response(xml, { headers: { "Content-Type": "application/xml; charset=utf-8", "Cache-Control": "public, max-age=900" } });
}
