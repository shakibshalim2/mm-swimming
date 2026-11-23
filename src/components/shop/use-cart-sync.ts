"use client";

import { useCallback, useEffect } from "react";
import { toast } from "sonner";
import { syncCart } from "@/app/(shop)/checkout/actions";
import { useCart } from "@/lib/cart-store";

/**
 * Brings the cart up to date with the shop: new prices, renamed products,
 * and removes items that were hidden, deleted or went out of stock.
 * Runs while `enabled` (cart open / checkout page) and whenever the cart's lines change.
 */
export function useCartSync(enabled: boolean) {
  const key = useCart((s) => s.items.map((i) => `${i.productId}:${i.variantId ?? 0}`).join(","));

  const sync = useCallback(async () => {
    const items = useCart.getState().items;
    if (items.length === 0) return;
    try {
      const updates = await syncCart(items.map((i) => ({ productId: i.productId, variantId: i.variantId })));
      if (updates.length === 0) return;
      const { removed, repriced } = useCart.getState().reconcile(updates);
      if (removed.length) {
        toast.warning(`এখন পাওয়া যাচ্ছে না, কার্ট থেকে সরানো হয়েছে: ${removed.join(", ")}`);
      }
      if (repriced.length) {
        toast.info(`দাম আপডেট হয়েছে: ${repriced.join(", ")}`);
      }
    } catch {
      // Offline or server busy: the server still checks everything when the order is placed
    }
  }, []);

  useEffect(() => {
    if (enabled && key) void sync();
  }, [enabled, key, sync]);

  return sync;
}
