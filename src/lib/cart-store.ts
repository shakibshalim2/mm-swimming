"use client";

import { create } from "zustand";
import { createJSONStorage, persist } from "zustand/middleware";

export type CartItem = {
  productId: number;
  variantId: number | null;
  slug: string;
  name: string;
  variantName: string | null;
  image: string | null;
  /** Price shown when added. The server recalculates prices at checkout. */
  unitPrice: number;
  quantity: number;
};

export const MAX_QTY = 99;

type CartState = {
  items: CartItem[];
  isOpen: boolean;
  add: (item: Omit<CartItem, "quantity">, quantity?: number) => void;
  setQuantity: (productId: number, variantId: number | null, quantity: number) => void;
  remove: (productId: number, variantId: number | null) => void;
  clear: () => void;
  setOpen: (open: boolean) => void;
  /** Applies the latest server data; returns what changed so the UI can tell the visitor. */
  reconcile: (updates: CartUpdate[]) => { removed: string[]; repriced: string[] };
};

export type CartUpdate = {
  productId: number;
  variantId: number | null;
  current: Pick<CartItem, "name" | "slug" | "variantName" | "image" | "unitPrice"> | null;
};

const same = (a: Pick<CartItem, "productId" | "variantId">, productId: number, variantId: number | null) =>
  a.productId === productId && a.variantId === variantId;

export const useCart = create<CartState>()(
  persist(
    (set, get) => ({
      items: [],
      reconcile: (updates) => {
        const removed: string[] = [];
        const repriced: string[] = [];
        const items: CartItem[] = [];
        for (const item of get().items) {
          const update = updates.find((u) => same(u, item.productId, item.variantId));
          if (!update) {
            items.push(item);
          } else if (!update.current) {
            removed.push(item.name.split("|")[0].trim());
          } else {
            if (update.current.unitPrice !== item.unitPrice) repriced.push(item.name.split("|")[0].trim());
            items.push({ ...item, ...update.current });
          }
        }
        if (removed.length || updates.length) set({ items });
        return { removed, repriced };
      },
      isOpen: false,
      add: (item, quantity = 1) =>
        set((state) => {
          const existing = state.items.find((i) => same(i, item.productId, item.variantId));
          if (existing) {
            return {
              items: state.items.map((i) =>
                same(i, item.productId, item.variantId)
                  ? { ...i, ...item, quantity: Math.min(MAX_QTY, i.quantity + quantity) }
                  : i,
              ),
            };
          }
          return { items: [...state.items, { ...item, quantity: Math.min(MAX_QTY, quantity) }] };
        }),
      setQuantity: (productId, variantId, quantity) =>
        set((state) => ({
          items: state.items.map((i) =>
            same(i, productId, variantId)
              ? { ...i, quantity: Math.max(1, Math.min(MAX_QTY, quantity)) }
              : i,
          ),
        })),
      remove: (productId, variantId) =>
        set((state) => ({ items: state.items.filter((i) => !same(i, productId, variantId)) })),
      clear: () => set({ items: [] }),
      setOpen: (isOpen) => set({ isOpen }),
    }),
    {
      name: "mm-cart",
      storage: createJSONStorage(() => localStorage),
      partialize: (state) => ({ items: state.items }),
    },
  ),
);

export function cartCount(items: CartItem[]) {
  return items.reduce((n, i) => n + i.quantity, 0);
}

export function cartSubtotal(items: CartItem[]) {
  return items.reduce((n, i) => n + i.unitPrice * i.quantity, 0);
}
