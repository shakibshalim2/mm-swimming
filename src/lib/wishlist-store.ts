"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

/** Saved products, kept in this browser (no login needed). */
export type WishItem = { id: number; slug: string; name: string; image: string | null; price: number; salePrice: number | null };

const MAX = 100;

type WishState = {
  items: WishItem[];
  toggle: (item: WishItem) => boolean;
  remove: (id: number) => void;
  has: (id: number) => boolean;
};

export const useWishlist = create<WishState>()(
  persist(
    (set, get) => ({
      items: [],
      /** Adds or removes; returns true when the product is now saved. */
      toggle: (item) => {
        const saved = get().items.some((i) => i.id === item.id);
        set({ items: saved ? get().items.filter((i) => i.id !== item.id) : [item, ...get().items].slice(0, MAX) });
        return !saved;
      },
      remove: (id) => set({ items: get().items.filter((i) => i.id !== id) }),
      has: (id) => get().items.some((i) => i.id === id),
    }),
    {
      name: "mm-wishlist",
      version: 1,
      storage: createJSONStorage(() => localStorage),
      // Ignore anything malformed someone put in localStorage
      merge: (persisted, current) => {
        const raw = (persisted as { items?: unknown })?.items;
        const items = Array.isArray(raw)
          ? raw.filter((i): i is WishItem => !!i && typeof i === "object" && Number.isInteger((i as WishItem).id) && typeof (i as WishItem).slug === "string").slice(0, MAX)
          : [];
        return { ...current, items };
      },
    },
  ),
);
