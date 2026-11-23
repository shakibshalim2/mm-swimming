"use client";

import Image from "next/image";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Minus, Plus, ShoppingBag, Trash2 } from "lucide-react";
import { Sheet, SheetContent, SheetFooter, SheetHeader, SheetTitle } from "@/components/ui/sheet";
import { Button } from "@/components/ui/button";
import { cartSubtotal, useCart } from "@/lib/cart-store";
import { formatPrice } from "@/lib/format";
import { track } from "@/lib/tracking";
import { useHydrated } from "./cart-button";
import { useCartSync } from "./use-cart-sync";

export function CartSheet() {
  const hydrated = useHydrated();
  const router = useRouter();
  const { items, isOpen, setOpen, setQuantity, remove } = useCart();
  const list = hydrated ? items : [];
  const subtotal = cartSubtotal(list);
  useCartSync(hydrated && isOpen);

  const checkout = () => {
    track("InitiateCheckout", {
      items: list.map((i) => ({
        id: String(i.productId),
        name: i.name,
        price: i.unitPrice,
        quantity: i.quantity,
        variant: i.variantName,
      })),
    });
    setOpen(false);
    router.push("/checkout");
  };

  return (
    <Sheet open={isOpen} onOpenChange={setOpen}>
      <SheetContent side="right" className="w-full gap-0 sm:max-w-md">
        <SheetHeader className="border-b">
          <SheetTitle className="text-lg font-bold">আপনার কার্ট ({list.length})</SheetTitle>
        </SheetHeader>

        {list.length === 0 ? (
          <div className="flex flex-1 flex-col items-center justify-center gap-3 p-8 text-center">
            <ShoppingBag className="size-12 text-muted-foreground/50" />
            <p className="font-semibold">কার্ট খালি</p>
            <p className="text-sm text-muted-foreground">পছন্দের প্রোডাক্ট কার্টে যোগ করুন।</p>
            <Button variant="outline" onClick={() => setOpen(false)} className="mt-2">
              কেনাকাটা চালিয়ে যান
            </Button>
          </div>
        ) : (
          <>
            <ul className="flex-1 divide-y overflow-y-auto px-4">
              {list.map((item) => (
                <li key={`${item.productId}-${item.variantId}`} className="flex gap-3 py-4">
                  <Link
                    href={`/products/${item.slug}`}
                    onClick={() => setOpen(false)}
                    className="relative size-20 shrink-0 overflow-hidden rounded-md border bg-white"
                  >
                    {item.image && (
                      <Image src={item.image} alt="" fill sizes="80px" className="object-contain p-1" />
                    )}
                  </Link>
                  <div className="min-w-0 flex-1">
                    <Link
                      href={`/products/${item.slug}`}
                      onClick={() => setOpen(false)}
                      className="line-clamp-2 text-sm font-semibold hover:text-ocean"
                    >
                      {item.name}
                    </Link>
                    {item.variantName && (
                      <p className="mt-0.5 text-xs text-muted-foreground">{item.variantName}</p>
                    )}
                    <div className="mt-2 flex items-center justify-between gap-2">
                      <div className="flex items-center rounded-md border">
                        <button
                          type="button"
                          className="grid size-7 place-items-center disabled:opacity-40"
                          onClick={() => setQuantity(item.productId, item.variantId, item.quantity - 1)}
                          disabled={item.quantity <= 1}
                          aria-label="Decrease quantity"
                        >
                          <Minus className="size-3.5" />
                        </button>
                        <span className="w-8 text-center text-sm font-semibold">{item.quantity}</span>
                        <button
                          type="button"
                          className="grid size-7 place-items-center"
                          onClick={() => setQuantity(item.productId, item.variantId, item.quantity + 1)}
                          aria-label="Increase quantity"
                        >
                          <Plus className="size-3.5" />
                        </button>
                      </div>
                      <span className="text-sm font-bold">{formatPrice(item.unitPrice * item.quantity)}</span>
                      <button
                        type="button"
                        className="text-muted-foreground hover:text-destructive"
                        onClick={() => remove(item.productId, item.variantId)}
                        aria-label={`Remove ${item.name}`}
                      >
                        <Trash2 className="size-4" />
                      </button>
                    </div>
                  </div>
                </li>
              ))}
            </ul>
            <SheetFooter className="border-t bg-muted/40">
              <div className="flex items-center justify-between text-base">
                <span className="font-semibold">Subtotal</span>
                <span className="font-bold">{formatPrice(subtotal)}</span>
              </div>
              <p className="text-xs text-muted-foreground">ডেলিভারি চার্জ চেকআউটে যোগ হবে।</p>
              <Button size="lg" className="h-11 text-base font-bold" onClick={checkout}>
                অর্ডার করুন (Checkout)
              </Button>
            </SheetFooter>
          </>
        )}
      </SheetContent>
    </Sheet>
  );
}
