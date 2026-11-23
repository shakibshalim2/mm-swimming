"use client";

import { useSyncExternalStore } from "react";
import { ShoppingCart } from "lucide-react";
import { cartCount, useCart } from "@/lib/cart-store";

const subscribeNoop = () => () => {};

/** True after hydration, so cart numbers from localStorage don't cause a mismatch. */
export function useHydrated() {
  return useSyncExternalStore(subscribeNoop, () => true, () => false);
}

export function CartButton() {
  const hydrated = useHydrated();
  const count = useCart((s) => cartCount(s.items));
  const setOpen = useCart((s) => s.setOpen);
  const shown = hydrated ? count : 0;

  return (
    <button
      type="button"
      onClick={() => setOpen(true)}
      className="relative grid size-10 place-items-center rounded-md border bg-white text-ocean-deep transition-colors hover:border-ocean hover:text-ocean"
      aria-label={`Cart, ${shown} items`}
    >
      <ShoppingCart className="size-5" />
      {shown > 0 && (
        <span className="absolute -top-1.5 -right-1.5 grid min-w-5 place-items-center rounded-full bg-sale px-1 text-[0.68rem] leading-5 font-bold text-white">
          {shown > 99 ? "99+" : shown}
        </span>
      )}
    </button>
  );
}
