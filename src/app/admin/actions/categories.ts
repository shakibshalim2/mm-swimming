"use server";

import { refresh, updateTag } from "next/cache";
import { z } from "zod";
import { logActivity } from "@/lib/activity";
import { NO_ACCESS_MESSAGE, requirePermission } from "@/lib/auth";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";
import { slugify } from "@/lib/slug";
import type { ActionResult } from "./orders";

const categorySchema = z.object({
  id: z.number().int().positive().nullable(),
  name: z.string().trim().min(2, "নাম লিখুন").max(100),
  parentId: z.number().int().positive().nullable(),
  sortOrder: z.number().int().min(0).max(10000),
});

export async function saveCategory(input: unknown): Promise<ActionResult> {
  const admin = await requirePermission("categories");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = categorySchema.safeParse(input);
  if (!parsed.success) return { ok: false, message: parsed.error.issues[0].message };
  const d = parsed.data;

  if (d.parentId) {
    if (d.parentId === d.id) return { ok: false, message: "নিজেকে parent করা যাবে না" };
    const parent = await prisma.category.findUnique({ where: { id: d.parentId } });
    if (!parent) return { ok: false, message: "Parent category পাওয়া যায়নি" };
    // Only two levels: a parent can't itself have a parent
    if (parent.parentId) return { ok: false, message: "শুধু দুই স্তরের category সমর্থিত" };
    if (d.id && (await prisma.category.count({ where: { parentId: d.id } })) > 0) {
      return { ok: false, message: "এই category-র sub-category আছে, তাই এটিকে sub-category করা যাবে না" };
    }
  }

  let slug = slugify(d.name);
  for (let n = 2; ; n++) {
    const found = await prisma.category.findUnique({ where: { slug }, select: { id: true } });
    if (!found || found.id === d.id) break;
    slug = `${slugify(d.name)}-${n}`;
  }

  const data = { name: d.name, slug, parentId: d.parentId, sortOrder: d.sortOrder };
  const before = d.id ? await prisma.category.findUnique({ where: { id: d.id }, select: { name: true } }) : null;
  if (d.id && !before) return { ok: false, message: "Category পাওয়া যায়নি" };
  if (d.id) await prisma.category.update({ where: { id: d.id }, data });
  else await prisma.category.create({ data });
  await logActivity(admin, {
    action: d.id ? "category.update" : "category.create",
    section: "categories",
    entityId: d.id,
    summary: before && before.name !== d.name ? `Category "${before.name}" এর নাম "${d.name}" করেছেন` : d.id ? `Category "${d.name}" এডিট করেছেন` : `নতুন category "${d.name}" তৈরি করেছেন`,
    details: { name: d.name, parentId: d.parentId, sortOrder: d.sortOrder },
  });

  updateTag(TAGS.categories);
  updateTag(TAGS.products);
  refresh();
  return { ok: true, message: d.id ? "Category আপডেট হয়েছে" : "Category তৈরি হয়েছে" };
}

export async function deleteCategory(id: unknown): Promise<ActionResult> {
  const admin = await requirePermission("categories", "delete");
  if (!admin) return { ok: false, message: NO_ACCESS_MESSAGE };
  const parsed = z.number().int().positive().safeParse(id);
  if (!parsed.success) return { ok: false, message: "Invalid category" };
  // Products and sub-categories are kept; their category is cleared
  const removed = await prisma.category.delete({ where: { id: parsed.data } }).catch(() => null);
  if (removed) {
    await logActivity(admin, {
      action: "category.delete",
      section: "categories",
      entityId: removed.id,
      summary: `Category "${removed.name}" ডিলিট করেছেন`,
    });
  }
  updateTag(TAGS.categories);
  updateTag(TAGS.products);
  refresh();
  return { ok: true, message: "Category ডিলিট হয়েছে" };
}
