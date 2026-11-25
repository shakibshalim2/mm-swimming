import "server-only";
import { cacheLife, cacheTag } from "next/cache";
import { faqGroups as DEFAULTS, type FaqGroup, type FaqGroupId } from "@/config/faqs";
import { TAGS } from "@/lib/catalog";
import { prisma } from "@/lib/db";

/** FAQs from Admin → FAQ; the built-in list (src/config/faqs.ts) until the admin has opened it. */
export async function getFaqGroups(): Promise<FaqGroup[]> {
  "use cache";
  cacheLife("days");
  cacheTag(TAGS.pages);
  const total = await prisma.faq.count();
  if (total === 0) return DEFAULTS;
  const rows = await prisma.faq.findMany({ where: { isActive: true }, orderBy: [{ sortOrder: "asc" }, { id: "asc" }] });
  return DEFAULTS.map((g) => ({ ...g, items: rows.filter((r) => r.group === g.id).map((r) => ({ q: r.question, a: r.answer })) })).filter((g) => g.items.length > 0);
}

export async function getFaqsFor(ids: FaqGroupId[]): Promise<FaqGroup[]> {
  const all = await getFaqGroups();
  return ids.map((id) => all.find((g) => g.id === id)).filter((g): g is FaqGroup => !!g);
}

/** Copies the built-in questions into the database the first time the admin opens FAQ. */
export async function ensureFaqRows(): Promise<void> {
  if ((await prisma.faq.count()) > 0) return;
  await prisma.faq.createMany({
    data: DEFAULTS.flatMap((g) => g.items.map((f, i) => ({ group: g.id, question: f.q, answer: f.a, sortOrder: i }))),
  });
}
