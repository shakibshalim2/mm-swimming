"use client";

import Link from "next/link";
import { ShoppingCart } from "lucide-react";
import { toast } from "sonner";
import { buttonVariants } from "@/components/ui/button";
import type { ProductCardData } from "@/lib/catalog";
import { useCart } from "@/lib/cart-store";
import { effectivePrice } from "@/lib/format";
import { track } from "@/lib/tracking";
import { cn } from "@/lib/utils";

const btn = cn(buttonVariants({ size: "lg" }), "mt-2 h-10 w-full font-semibold");

/** Product card button. Products with options open the product page instead. */
export function AddToCartButton({ product }: { product: ProductCardData }) {
  const add = useCart((s) => s.add);
  const setOpen = useCart((s) => s.setOpen);

  if (product.hasVariants) {
    return (
      <Link href={`/products/${product.slug}`} className={cn(btn, "bg-secondary text-secondary-foreground hover:bg-accent")}>
        Select option
      </Link>
    );
  }

  if (!product.inStock) {
    return (
      <button type="button" disabled className={btn}>
        Out of stock
      </button>
    );
  }

  const onAdd = () => {
    const unitPrice = effectivePrice(product);
    add({
      productId: product.id,
      variantId: null,
      slug: product.slug,
      name: product.name,
      variantName: null,
      image: product.image,
      unitPrice,
    });
    track("AddToCart", {
      items: [{ id: String(product.id), name: product.name, price: unitPrice, quantity: 1 }],
    });
    toast.success("কার্টে যোগ হয়েছে", {
      action: { label: "View cart", onClick: () => setOpen(true) },
    });
  };

  return (
    <button type="button" onClick={onAdd} className={btn}>
      <ShoppingCart className="size-4" />
      Add to cart
    </button>
  );
}
