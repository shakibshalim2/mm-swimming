"use client";

import { useEffect } from "react";
import { track, type TrackItem } from "@/lib/tracking";

/** Sends the Purchase event once per order (not again on page refresh). */
export function PurchaseTracker({ orderNumber, total }: { orderNumber: string; total: number }) {
  useEffect(() => {
    const key = `mm-order-${orderNumber}`;
    try {
      const saved = sessionStorage.getItem(key);
      if (!saved) return;
      const { items } = JSON.parse(saved) as { items: TrackItem[] };
      track("Purchase", { items, value: total, orderId: orderNumber });
      sessionStorage.removeItem(key);
    } catch {
      // storage blocked: skip
    }
  }, [orderNumber, total]);
  return null;
}
