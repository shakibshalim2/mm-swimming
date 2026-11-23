"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingCart, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { whatsappLink } from "@/config/site";
import type { ProductDetail } from "@/lib/catalog";
import { MAX_QTY, useCart } from "@/lib/cart-store";
import { discountPercent, effectivePrice, formatPrice } from "@/lib/format";
import { track } from "@/lib/tracking";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "./icons";

export function ProductPurchase({ product }: { product: ProductDetail }) {
  const router = useRouter();
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);
  const firstAvailable = product.variants.find((v) => v.inStock) ?? product.variants[0];
  const [variantId, setVariantId] = useState<number | null>(firstAvailable?.id ?? null);
  const [qty, setQty] = useState(1);

  const variant = product.variants.find((v) => v.id === variantId) ?? null;
  const priced = variant ?? product;
  const unitPrice = effectivePrice(priced);
  const off = discountPercent(priced);
  const available = variant ? variant.inStock && product.inStock : product.inStock;

  useEffect(() => {
    track("ViewContent", {
      items: [{ id: String(product.id), name: product.name, price: effectivePrice(product), quantity: 1 }],
    });
  }, [product]);

  const addToCart = () => {
    add(
      {
        productId: product.id,
        variantId: variant?.id ?? null,
        slug: product.slug,
        name: product.name,
        variantName: variant?.name ?? null,
        image: variant?.imageUrl ?? product.images[0] ?? null,
        unitPrice,
      },
      qty,
    );
    track("AddToCart", {
      items: [{ id: String(product.id), name: product.name, price: unitPrice, quantity: qty, variant: variant?.name }],
    });
  };

  const whatsappMessage = `আমি এই প্রোডাক্টটি অর্ডার করতে চাই:\n${product.name}${
    variant ? `\nOption: ${variant.name}` : ""
  }\nQuantity: ${qty}\nPrice: ${formatPrice(unitPrice * qty)}`;

  return (
    <div className="mt-5 space-y-5">
      <div className="flex flex-wrap items-end gap-3 border-y py-4">
        <span className="text-3xl font-extrabold text-ocean-deep">{formatPrice(unitPrice)}</span>
        {off > 0 && (
          <>
            <span className="pb-1 text-lg text-muted-foreground line-through">{formatPrice(priced.price)}</span>
            <span className="mb-1 rounded-sm bg-sale px-2 py-0.5 text-sm font-bold text-white">-{off}%</span>
          </>
        )}
        <span
          className={cn(
            "mb-1 ml-auto rounded-sm px-2 py-0.5 text-xs font-semibold",
            available ? "bg-whatsapp/10 text-whatsapp" : "bg-destructive/10 text-destructive",
          )}
        >
          {available ? "In stock" : "Out of stock"}
        </span>
      </div>

      {product.variants.length > 0 && (
        <fieldset>
          <legend className="mb-2 text-sm font-bold text-ocean-deep">Option</legend>
          <div className="flex flex-wrap gap-2">
            {product.variants.map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setVariantId(v.id)}
                disabled={!v.inStock}
                aria-pressed={v.id === variantId}
                className={cn(
                  "rounded-md border-2 px-3 py-2 text-sm font-semibold transition-colors disabled:cursor-not-allowed disabled:opacity-40 disabled:line-through",
                  v.id === variantId ? "border-ocean bg-secondary text-ocean" : "border-border bg-white hover:border-ocean/50",
                )}
              >
                {v.name}
                <span className="ml-1.5 text-xs font-normal text-muted-foreground">{formatPrice(effectivePrice(v))}</span>
              </button>
            ))}
          </div>
        </fieldset>
      )}

      <div className="flex flex-wrap items-center gap-3">
        <div className="flex h-12 items-center rounded-md border bg-white">
          <button
            type="button"
            className="grid h-full w-11 place-items-center disabled:opacity-40"
            onClick={() => setQty((q) => Math.max(1, q - 1))}
            disabled={qty <= 1}
            aria-label="Decrease quantity"
          >
            <Minus className="size-4" />
          </button>
          <span className="w-10 text-center font-bold" aria-live="polite">{qty}</span>
          <button
            type="button"
            className="grid h-full w-11 place-items-center disabled:opacity-40"
            onClick={() => setQty((q) => Math.min(MAX_QTY, q + 1))}
            disabled={qty >= MAX_QTY}
            aria-label="Increase quantity"
          >
            <Plus className="size-4" />
          </button>
        </div>
        <Button
          variant="outline"
          size="lg"
          className="h-12 flex-1 border-2 border-ocean text-base font-bold text-ocean"
          disabled={!available}
          onClick={() => {
            addToCart();
            toast.success("কার্টে যোগ হয়েছে", { action: { label: "View cart", onClick: () => setOpen(true) } });
          }}
        >
          <ShoppingCart /> Add to cart
        </Button>
      </div>

      <Button
        size="lg"
        className="h-12 w-full text-base font-bold"
        disabled={!available}
        onClick={() => {
          addToCart();
          router.push("/checkout");
        }}
      >
        <Zap /> এখনই অর্ডার করুন
      </Button>

      <a
        href={whatsappLink(whatsappMessage)}
        target="_blank"
        rel="noopener noreferrer"
        onClick={() => track("Contact")}
        className="flex h-12 w-full items-center justify-center gap-2 rounded-lg bg-whatsapp text-base font-bold text-white hover:bg-whatsapp/90"
      >
        <WhatsAppIcon className="size-5" /> WhatsApp-এ অর্ডার করুন
      </a>
    </div>
  );
}
