import "server-only";
import type { Prisma } from "@/generated/prisma/client";

type Tx = Prisma.TransactionClient;
export type StockLine = { productId: number | null; variantId: number | null; quantity: number; name?: string };

/** Thrown inside a transaction when a strict reservation finds too little stock. */
export class OutOfStockError extends Error {
  constructor(
    public productName: string,
    public left: number,
  ) {
    super(`out of stock: ${productName}`);
  }
}

/**
 * Takes the ordered quantity out of stock.
 * strict (website checkout): fails unless enough is left, checked and taken in one step so two buyers can't get the last piece.
 * not strict (staff orders): takes what is there and stops at zero.
 * Anything that reaches zero is switched to "out of stock" on the website.
 */
export async function reserveStock(tx: Tx, lines: StockLine[], { strict }: { strict: boolean }) {
  for (const l of lines) {
    if (!l.productId || l.quantity <= 0) continue;
    const table = l.variantId ? tx.productVariant : tx.product;
    const id = l.variantId ?? l.productId;
    // Prisma's model delegates differ in type but share this shape
    const t = table as unknown as typeof tx.product;
    const taken = await t.updateMany({ where: { id, stock: { gte: l.quantity } }, data: { stock: { decrement: l.quantity } } });
    if (!taken.count) {
      const row = await t.findUnique({ where: { id }, select: { stock: true } });
      if (strict) throw new OutOfStockError(l.name ?? "", row?.stock ?? 0);
      if (row && row.stock > 0) await t.update({ where: { id }, data: { stock: 0 } });
    }
    await t.updateMany({ where: { id, stock: 0 }, data: { inStock: false } });
  }
}

/** Puts quantities back. Items that had run out (stock 0) are switched back on sale. */
export async function restoreStock(tx: Tx, lines: StockLine[]) {
  for (const l of lines) {
    if (!l.productId || l.quantity <= 0) continue;
    const id = l.variantId ?? l.productId;
    const t = (l.variantId ? tx.productVariant : tx.product) as unknown as typeof tx.product;
    const ranOut = await t.findFirst({ where: { id, stock: 0, inStock: false }, select: { id: true } });
    await t.updateMany({ where: { id }, data: { stock: { increment: l.quantity }, ...(ranOut ? { inStock: true } : {}) } });
  }
}
