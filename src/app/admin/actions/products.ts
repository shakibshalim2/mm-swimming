"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { Prisma } from "@/generated/prisma/client";
import { changes, fieldList, listNames, logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { isUploadedVideo, youtubeId } from "@/lib/video";
import { slugify } from "@/lib/slug";
import type { ActionResult } from "./orders";

// At least ৳1, so nothing can be ordered for free by mistake
const price = z
  .number("দাম সংখ্যায় লিখুন")
  .int("দাম পূর্ণ সংখ্যা হতে হবে")
  .min(1, "দাম কমপক্ষে ৳1")
  .max(10_000_000, "দাম অনেক বেশি");
const count = z
  .number("সংখ্যায় লিখুন")
  .int("পূর্ণ সংখ্যা লিখুন")
  .min(0, "০ বা তার বেশি লিখুন")
  .max(1_000_000, "সংখ্যা অনেক বড়");
// Only files from our own upload folder, no "../" tricks
const imageUrl = z
  .string()
  .regex(/^\/uploads\/[a-zA-Z0-9/_.-]+$/, "ছবি সঠিক নয়, আবার আপলোড করুন")
  .refine((u) => !u.includes(".."), "ছবি সঠিক নয়, আবার আপলোড করুন");

const productSchema = z
  .object({
    id: z.number().int().positive().nullable(),
    name: z.string().trim().min(2, "প্রোডাক্টের নাম লিখুন").max(250, "নাম অনেক বড় (২৫০ অক্ষর)"),
    slug: z.string().trim().max(120, "Slug অনেক বড়"),
    sku: z.string().trim().max(60, "Product code অনেক বড়"),
    shortDescription: z.string().trim().max(500, "ছোট বিবরণ ৫০০ অক্ষরের মধ্যে লিখুন"),
    description: z.string().max(20000, "বিবরণ অনেক বড়"),
    price,
    salePrice: price.nullable(),
    costPrice: count.nullable(),
    stock: count,
    inStock: z.boolean(),
    isActive: z.boolean(),
    isFeatured: z.boolean(),
    categoryId: z.number().int().positive().nullable(),
    sortOrder: count,
    images: z.array(imageUrl).max(15, "সর্বোচ্চ ১৫টি ছবি"),
    seoTitle: z.string().trim().max(70, "SEO শিরোনাম ৭০ অক্ষরের মধ্যে লিখুন").default(""),
    seoDescription: z.string().trim().max(170, "SEO বিবরণ ১৭০ অক্ষরের মধ্যে লিখুন").default(""),
    datasheetUrl: z.union([z.literal(""), z.url({ protocol: /^https?$/, error: "সঠিক লিংক দিন (https://...)" }).max(500)]).default(""),
    videoUrl: z
      .string()
      .trim()
      .max(300)
      .default("")
      .refine((v) => v === "" || youtubeId(v) !== null || isUploadedVideo(v), "ভিডিওর লিংক সঠিক নয় (YouTube লিংক দিন বা ভিডিও আপলোড করুন)"),
    variants: z
      .array(
        z.object({
          id: z.number().int().positive().nullable(),
          name: z.string().trim().min(1, "অপশনের নাম লিখুন").max(100, "অপশনের নাম অনেক বড়"),
          sku: z.string().trim().max(60, "অপশনের code অনেক বড়"),
          price,
          salePrice: price.nullable(),
          costPrice: count.nullable(),
          stock: count,
          inStock: z.boolean(),
          imageUrl: imageUrl.nullable(),
        }),
      )
      .max(50, "সর্বোচ্চ ৫০টি অপশন"),
  })
  .refine((p) => p.salePrice === null || p.salePrice < p.price, {
    message: "Sale price রেগুলার দামের চেয়ে কম হতে হবে",
    path: ["salePrice"],
  })
  .refine((p) => p.variants.every((v) => v.salePrice === null || v.salePrice < v.price), {
    message: "অপশনের Sale price তার রেগুলার দামের চেয়ে কম হতে হবে",
    path: ["variants"],
  })
  .refine((p) => new Set(p.variants.map((v) => v.name.toLowerCase())).size === p.variants.length, {
    message: "একই নামের দুইটি অপশন রাখা যাবে না",
    path: ["variants"],
  });

export type ProductInput = z.input<typeof productSchema>;

async function uniqueSlug(base: string, excludeId: number | null) {
  let slug = base;
  for (let n = 2; ; n++) {
    const found = await prisma.product.findUnique({ where: { slug }, select: { id: true } });
    if (!found || found.id === excludeId) return slug;
    slug = `${base}-${n}`;
  }
}

export async function saveProduct(input: unknown): Promise<ActionResult & { id?: number }> {
  const admin = await requirePermission("products");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = productSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;

  if (d.sku) {
    const dup = await prisma.product.findUnique({ where: { sku: d.sku }, select: { id: true } });
    if (dup && dup.id !== d.id) return { ok: false, message: "এই Product code আগে ব্যবহার হয়েছে" };
  }
  if (d.categoryId && !(await prisma.category.findUnique({ where: { id: d.categoryId } }))) {
    return { ok: false, message: "Category পাওয়া যায়নি" };
  }

  const slug = await uniqueSlug(slugify(d.slug || d.name), d.id);
  const data = {
    name: d.name,
    slug,
    sku: d.sku || null,
    shortDescription: d.shortDescription || null,
    description: d.description,
    price: d.price,
    salePrice: d.salePrice,
    costPrice: d.costPrice,
    stock: d.stock,
    inStock: d.inStock,
    isActive: d.isActive,
    isFeatured: d.isFeatured,
    categoryId: d.categoryId,
    sortOrder: d.sortOrder,
    videoUrl: d.videoUrl || null,
    seoTitle: d.seoTitle || null,
    seoDescription: d.seoDescription || null,
    datasheetUrl: d.datasheetUrl || null,
  };

  const before = d.id
    ? await prisma.product.findUnique({ where: { id: d.id }, include: { images: { orderBy: { sortOrder: "asc" } }, variants: { orderBy: { sortOrder: "asc" } } } })
    : null;
  if (d.id && !before) return { ok: false, message: "প্রোডাক্ট পাওয়া যায়নি" };

  let id: number;
  try {
    id = await prisma.$transaction(async (tx) => {
      const product = d.id ? await tx.product.update({ where: { id: d.id }, data }) : await tx.product.create({ data });

      await tx.productImage.deleteMany({ where: { productId: product.id } });
      if (d.images.length) {
        await tx.productImage.createMany({
          data: d.images.map((url, i) => ({ productId: product.id, url, sortOrder: i })),
        });
      }

      const keep = d.variants.filter((v) => v.id).map((v) => v.id!);
      await tx.productVariant.deleteMany({ where: { productId: product.id, id: { notIn: keep } } });
      for (const [i, v] of d.variants.entries()) {
        const vData = {
          name: v.name,
          sku: v.sku || null,
          price: v.price,
          salePrice: v.salePrice,
          costPrice: v.costPrice,
          stock: v.stock,
          inStock: v.inStock,
          imageUrl: v.imageUrl,
          sortOrder: i,
        };
        if (v.id) {
          await tx.productVariant.updateMany({ where: { id: v.id, productId: product.id }, data: vData });
        } else {
          await tx.productVariant.create({ data: { ...vData, productId: product.id } });
        }
      }
      return product.id;
    });
  } catch (err) {
    // Two saves at the same moment can still collide on the unique product code / slug
    if (err instanceof Prisma.PrismaClientKnownRequestError && err.code === "P2002") {
      return { ok: false, message: "এই Product code বা slug আগে ব্যবহার হয়েছে। আবার চেষ্টা করুন।" };
    }
    throw err;
  }

  const shortName = d.name.split("|")[0].trim();
  if (before) {
    const changed = changes(before, data) ?? {};
    const imgs = (list: string[]) => list.join(" | ");
    if (imgs(before.images.map((i) => i.url)) !== imgs(d.images)) {
      changed.images = [`${before.images.length} টি`, `${d.images.length} টি`];
    }
    const variantText = (vs: { name: string; price: number; salePrice: number | null; inStock: boolean }[]) =>
      vs.map((v) => `${v.name}: ৳${v.salePrice ?? v.price}${v.inStock ? "" : " (out)"}`).join(", ");
    if (variantText(before.variants) !== variantText(d.variants)) {
      changed.variants = [variantText(before.variants) || null, variantText(d.variants) || null];
    }
    if (Object.keys(changed).length) {
      await logActivity(admin, {
        action: "product.update",
        section: "products",
        entityId: id,
        summary: `প্রোডাক্ট "${shortName}" এডিট করেছেন (${fieldList(changed)})`,
        details: changed,
      });
    }
  } else {
    await logActivity(admin, {
      action: "product.create",
      section: "products",
      entityId: id,
      summary: `নতুন প্রোডাক্ট "${shortName}" যোগ করেছেন (৳${d.salePrice ?? d.price})`,
      details: { price: d.price, salePrice: d.salePrice, isActive: d.isActive, variants: d.variants.length, images: d.images.length },
    });
  }

  updateTag(TAGS.products);
  refresh();
  return { ok: true, message: d.id ? "প্রোডাক্ট আপডেট হয়েছে" : "প্রোডাক্ট তৈরি হয়েছে", id };
}

const bulkSchema = z.object({
  ids: z.array(z.number().int().positive()).min(1, "কোনো প্রোডাক্ট সিলেক্ট করা হয়নি").max(1000),
  action: z.enum(["activate", "deactivate", "in-stock", "out-of-stock", "feature", "unfeature", "category", "delete"]),
  categoryId: z.number().int().positive().nullable().optional(),
});

export async function bulkProducts(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("products");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = bulkSchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const { ids, action, categoryId } = parsed.data;
  const where = { id: { in: ids } };
  const names = (await prisma.product.findMany({ where, select: { name: true } })).map((p) => p.name.split("|")[0].trim());

  let count = 0;
  switch (action) {
    case "delete":
      if (!(await requirePermission("products", "delete"))) return { ok: false, message: NO_ACCESS_MESSAGE };
      ({ count } = await prisma.product.deleteMany({ where }));
      break;
    case "category":
      if (categoryId && !(await prisma.category.findUnique({ where: { id: categoryId } }))) {
        return { ok: false, message: "Category পাওয়া যায়নি" };
      }
      ({ count } = await prisma.product.updateMany({ where, data: { categoryId: categoryId ?? null } }));
      break;
    default: {
      const data = {
        activate: { isActive: true },
        deactivate: { isActive: false },
        "in-stock": { inStock: true },
        "out-of-stock": { inStock: false },
        feature: { isFeatured: true },
        unfeature: { isFeatured: false },
      }[action];
      ({ count } = await prisma.product.updateMany({ where, data }));
    }
  }

  const actionLabel = {
    activate: "website-এ দেখানো (Show)",
    deactivate: "লুকানো (Hide)",
    "in-stock": "In stock",
    "out-of-stock": "Out of stock",
    feature: "Featured",
    unfeature: "Featured থেকে সরানো",
    category: "Category পরিবর্তন",
    delete: "ডিলিট",
  }[action];
  await logActivity(admin, {
    action: action === "delete" ? "product.delete" : `product.bulk_${action}`,
    section: "products",
    summary: `${count} টি প্রোডাক্ট: ${actionLabel} — ${listNames(names)}`,
    details: { action, categoryId: categoryId ?? null, products: names },
  });
  updateTag(TAGS.products);
  refresh();
  return { ok: true, message: `${count} টি প্রোডাক্ট আপডেট হয়েছে` };
}

export async function duplicateProduct(id: unknown): Promise<ActionResult & { id?: number }> {
  const admin = await requirePermission("products");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const pid = z.number().int().positive().safeParse(id);
  if (!pid.success) return { ok: false, message: "Invalid product" };

  const p = await prisma.product.findUnique({
    where: { id: pid.data },
    include: { images: true, variants: true },
  });
  if (!p) return { ok: false, message: "প্রোডাক্ট পাওয়া যায়নি" };

  const copy = await prisma.product.create({
    data: {
      name: `${p.name} (copy)`,
      slug: await uniqueSlug(`${p.slug}-copy`, null),
      sku: null,
      shortDescription: p.shortDescription,
      description: p.description,
      price: p.price,
      salePrice: p.salePrice,
      stock: p.stock,
      inStock: p.inStock,
      isActive: false,
      isFeatured: false,
      weight: p.weight,
      categoryId: p.categoryId,
      sortOrder: p.sortOrder,
      images: { create: p.images.map((i) => ({ url: i.url, sortOrder: i.sortOrder })) },
      variants: {
        create: p.variants.map((v) => ({
          name: v.name,
          sku: null,
          price: v.price,
          salePrice: v.salePrice,
          stock: v.stock,
          inStock: v.inStock,
          imageUrl: v.imageUrl,
          sortOrder: v.sortOrder,
        })),
      },
    },
  });
  await logActivity(admin, {
    action: "product.duplicate",
    section: "products",
    entityId: copy.id,
    summary: `প্রোডাক্ট "${p.name.split("|")[0].trim()}" কপি করেছেন`,
  });
  updateTag(TAGS.products);
  refresh();
  return { ok: true, message: "কপি তৈরি হয়েছে (Hidden অবস্থায়)", id: copy.id };
}
