"use client";

import { useEffect, useRef } from "react";
import { saveCheckoutDraft } from "@/app/(shop)/checkout/draft-action";
import type { CartItem } from "@/lib/cart-store";

const looksLikeBdMobile = (v: string) => /^(?:\+?88)?01[3-9]\d{8}$/.test(v.replace(/[\s-]/g, ""));

/** Saves the checkout (phone, name, place, cart) a moment after the customer stops typing, so the shop can follow up if they leave. */
export function useCheckoutDraft({ phone, name, location, items }: { phone: string; name: string; location: string; items: CartItem[] }) {
  const last = useRef("");
  useEffect(() => {
    if (!looksLikeBdMobile(phone) || items.length === 0) return;
    const payload = {
      phone,
      name: name.trim().slice(0, 100),
      location: location.slice(0, 150),
      items: items.map((i) => ({ productId: i.productId, variantId: i.variantId, quantity: i.quantity })),
    };
    const key = JSON.stringify(payload);
    if (key === last.current) return;
    const id = setTimeout(() => {
      last.current = key;
      saveCheckoutDraft(payload).catch(() => {});
    }, 1500);
    return () => clearTimeout(id);
  }, [phone, name, location, items]);
}
