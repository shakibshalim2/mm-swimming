"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Heart } from "lucide-react";
import { wishlistProducts } from "@/app/(shop)/wishlist/actions";
import { buttonVariants } from "@/components/ui/button";
import type { ProductCardData } from "@/lib/catalog";
import { cn } from "@/lib/utils";
import { useWishlist } from "@/lib/wishlist-store";
import { ProductGrid, ProductGridSkeleton, type DeliveryTime } from "./product-card";

/** Saved products with today's price and stock (loaded fresh from the server). */
export function WishlistView() {
  const ids = useWishlist((s) => s.items.map((i) => i.id).join(","));
  const remove = useWishlist((s) => s.remove);
  const [data, setData] = useState<{ key: string; products: ProductCardData[]; delivery: DeliveryTime } | null>(null);

  useEffect(() => {
    // Wait for the saved list to load from this browser
    const run = () => {
      const list = useWishlist.getState().items.map((i) => i.id);
      const key = list.join(",");
      wishlistProducts(list).then((r) => {
        // Products the shop removed disappear from the list too
        const live = new Set(r.products.map((p) => p.id));
        list.filter((id) => !live.has(id)).forEach(remove);
        setData({ key, ...r });
      });
    };
    if (useWishlist.persist.hasHydrated()) run();
    else return useWishlist.persist.onFinishHydration(run);
  }, [ids, remove]);

  if (!data) return <ProductGridSkeleton count={4} />;
  // Hearts removed on this page drop out right away
  const shown = data.products.filter((p) => ids.split(",").includes(String(p.id)));
  if (shown.length === 0) {
    return (
      <div className="mx-auto max-w-md rounded-3xl bg-white p-10 text-center ring-1 ring-border">
        <span className="mx-auto grid size-14 place-items-center rounded-full bg-rose-50 text-rose-500">
          <Heart className="size-7" />
        </span>
        <p className="mt-4 font-bangla font-semibold text-ocean-deep">উইশলিস্ট খালি</p>
        <p className="mt-1 font-bangla text-sm text-muted-foreground">পছন্দের প্রোডাক্টের ♥ চাপুন, পরে এখান থেকে সহজে কিনতে পারবেন।</p>
        <Link href="/products" className={cn(buttonVariants(), "mt-5 h-10 px-5 font-bold")}>
          প্রোডাক্ট দেখুন
        </Link>
      </div>
    );
  }
  return <ProductGrid products={shown} delivery={data.delivery} />;
}
