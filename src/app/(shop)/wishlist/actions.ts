"use server";

import { z } from "zod";
import { getCardsByIds, getSettings, type ProductCardData } from "@/lib/catalog";

const idsSchema = z.array(z.number().int().positive()).max(100);

/** Fresh price, stock and reviews for the products saved in this browser. */
export async function wishlistProducts(ids: unknown): Promise<{ products: ProductCardData[]; delivery: { inside: string; outside: string } }> {
  const parsed = idsSchema.safeParse(ids);
  const [products, s] = await Promise.all([getCardsByIds(parsed.success ? [...new Set(parsed.data)] : []), getSettings()]);
  return { products, delivery: { inside: s.deliveryTimeInside, outside: s.deliveryTimeOutside } };
}
