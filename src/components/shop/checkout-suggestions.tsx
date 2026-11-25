"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { Check, ImageOff, Plus, PlusCircle } from "lucide-react";
import { checkoutSuggestions } from "@/app/(shop)/checkout/actions";
import type { ProductCardData } from "@/lib/catalog";
import { useCart } from "@/lib/cart-store";
import { discountPercent, effectivePrice, formatPrice } from "@/lib/format";
import { track } from "@/lib/tracking";
import { cn } from "@/lib/utils";

/** "Customers also add": one-tap extras related to what's in the cart. */
export function CheckoutSuggestions() {
  const items = useCart((s) => s.items);
  const add = useCart((s) => s.add);
  const key = [...new Set(items.map((i) => i.productId))].sort((a, b) => a - b).join(",");
  const [list, setList] = useState<{ key: string; products: ProductCardData[] } | null>(null);

  useEffect(() => {
    if (!key) return;
    let live = true;
    checkoutSuggestions(key.split(",").map(Number))
      .then((products) => live && setList({ key, products }))
      .catch(() => {});
    return () => {
      live = false;
    };
  }, [key]);

  // Keep showing the last list while a new one loads; drop products that are now in the cart
  const inCart = new Set(items.map((i) => i.productId));
  const shown = (list?.products ?? []).filter((p) => !inCart.has(p.id) || list?.key !== key);
  if (!key || shown.length === 0) return null;

  return (
    <section className="rounded-3xl bg-shallow/60 p-5 ring-1 ring-sky-100 md:p-6" aria-labelledby="also-add">
      <h2 id="also-add" className="flex items-center gap-2 font-display text-lg font-bold text-ocean-deep">
        <PlusCircle className="size-5 fill-ocean text-white" /> এগুলোও লাগতে পারে
      </h2>
      <p className="mt-1 font-bangla text-sm text-muted-foreground">এক চাপে এই অর্ডারেই যোগ করুন। এক্সেসরিজ আপনার মডেলের সাথে মেলে কিনা দেখে নিন।</p>
      <ul className="mt-4 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-4">
        {shown.map((p) => {
          const added = inCart.has(p.id);
          const price = effectivePrice(p);
          const title = p.name.split("|")[0].trim();
          return (
            <li key={p.id} className="flex flex-col rounded-2xl bg-white p-3 ring-1 ring-border">
              <span className="relative mx-auto aspect-square w-full max-w-32 overflow-hidden rounded-xl bg-shallow/40">
                {p.image ? <Image src={p.image} alt="" fill sizes="128px" className="object-contain p-2 mix-blend-multiply" /> : <ImageOff className="m-auto size-6 text-muted-foreground" />}
              </span>
              <p className="mt-2 line-clamp-2 text-sm leading-snug font-semibold">{title}</p>
              <p className="mt-auto flex flex-wrap items-baseline gap-x-1.5 pt-1">
                <span className="font-bold text-ocean">{formatPrice(price)}</span>
                {discountPercent(p) > 0 && <span className="text-xs text-muted-foreground line-through">{formatPrice(p.price)}</span>}
              </p>
              <button
                type="button"
                disabled={added}
                onClick={() => {
                  add({ productId: p.id, variantId: null, slug: p.slug, name: p.name, variantName: null, image: p.image, unitPrice: price }, 1);
                  track("AddToCart", { items: [{ id: String(p.id), name: p.name, price, quantity: 1 }] });
                }}
                className={cn(
                  "mt-2 inline-flex h-9 items-center justify-center gap-1 rounded-full text-sm font-semibold ring-1 transition",
                  added ? "bg-emerald-50 text-emerald-700 ring-emerald-200" : "text-ocean ring-ocean/30 hover:bg-ocean hover:text-white",
                )}
              >
                {added ? <Check className="size-4" /> : <Plus className="size-4" />} {added ? "যোগ হয়েছে" : "অর্ডারে যোগ"}
              </button>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
