"use client";

import { useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { CircleCheck, CircleX, Minus, Plus, ShoppingCart, Truck, Zap } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { whatsappLink } from "@/config/site";
import type { ProductDetail } from "@/lib/catalog";
import { MAX_QTY, useCart } from "@/lib/cart-store";
import { discountPercent, effectivePrice, formatPrice } from "@/lib/format";
import { track } from "@/lib/tracking";
import { cn } from "@/lib/utils";
import { WhatsAppIcon } from "./icons";
import type { DeliveryTime } from "./product-card";
import { WishlistButton } from "./wishlist-button";

/** The order box: price, stock, delivery time, options, quantity and the buy buttons. */
export function ProductPurchase({ product, delivery }: { product: ProductDetail; delivery: DeliveryTime }) {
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
    <div className="space-y-5 rounded-3xl bg-white p-5 shadow-[0_0_0_1px_var(--border),0_24px_50px_-34px_rgba(8,60,110,0.45)] md:p-6">
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold text-ocean-deep">অর্ডার করুন</p>
        <WishlistButton
          size="sm"
          item={{ id: product.id, slug: product.slug, name: product.name.split("|")[0].trim(), image: product.images[0] ?? null, price: product.price, salePrice: product.salePrice }}
        />
      </div>
      <div>
        <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
          <span className="font-display text-3xl font-extrabold text-ocean-deep">{formatPrice(unitPrice)}</span>
          {off > 0 && (
            <>
              <span className="text-lg text-muted-foreground line-through">{formatPrice(priced.price)}</span>
              <span className="rounded-full bg-sale px-2 py-0.5 text-sm font-bold text-white">-{off}%</span>
            </>
          )}
        </div>
        {off > 0 && <p className="mt-1 text-sm font-semibold text-sale">সাশ্রয় {formatPrice(priced.price - unitPrice)}</p>}
        <p className="mt-1 font-bangla text-xs text-muted-foreground">ডেলিভারি চার্জ চেকআউটে জেলা বেছে নিলে যোগ হবে।</p>
      </div>
      <div className="space-y-2 border-t pt-4 text-sm">
        <p className={cn("inline-flex items-center gap-1.5 rounded-full px-3 py-1 font-semibold", available ? "bg-emerald-50 text-emerald-700" : "bg-rose-50 text-rose-600")}>
          {available ? <CircleCheck className="size-4" /> : <CircleX className="size-4" />}
          {available ? "স্টকে আছে" : "স্টক নেই"}
        </p>
        <p className="flex items-start gap-2 font-bangla text-muted-foreground">
          <Truck className="mt-0.5 size-4 shrink-0 text-ocean" />
          <span>
            ডেলিভারি সময়: ঢাকায় <strong className="text-foreground">{delivery.inside}</strong>, ঢাকার বাইরে <strong className="text-foreground">{delivery.outside}</strong>
          </span>
        </p>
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
