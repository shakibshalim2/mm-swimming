import Image from "next/image";
import Link from "next/link";
import { CircleCheck, CircleX, ImageOff, ShoppingBag, Star, Truck } from "lucide-react";
import type { ProductCardData } from "@/lib/catalog";
import { discountPercent, effectivePrice, formatPrice, splitProductName } from "@/lib/format";
import { cn } from "@/lib/utils";
import { AddToCartButton } from "./add-to-cart-button";
import { WishlistButton } from "./wishlist-button";

export type DeliveryTime = { inside: string; outside: string };

/** 5 small stars, filled to the average rating. */
export function Stars({ rating, className }: { rating: number; className?: string }) {
  return (
    <span className={cn("inline-flex", className)} aria-hidden="true">
      {[1, 2, 3, 4, 5].map((i) => (
        <Star key={i} className={cn("size-3.5", i <= Math.round(rating) ? "fill-amber-400 text-amber-400" : "text-amber-300")} />
      ))}
    </span>
  );
}

export function ProductCard({ product, priority = false, delivery }: { product: ProductCardData; priority?: boolean; delivery?: DeliveryTime }) {
  const { title, subtitle } = splitProductName(product.name);
  const off = discountPercent(product);
  const href = `/products/${product.slug}`;

  return (
    <article className="group relative flex flex-col">
      <WishlistButton
        size="sm"
        className="absolute top-2 right-2 z-10"
        item={{ id: product.id, slug: product.slug, name: title, image: product.image, price: product.price, salePrice: product.salePrice }}
      />
      <Link href={href} className="relative block aspect-square overflow-hidden rounded-xl bg-shallow" aria-label={title}>
        {product.image ? (
          <Image
            src={product.image}
            alt={title}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-contain p-4 mix-blend-multiply transition-transform duration-500 ease-out group-hover:-translate-y-1 group-hover:scale-[1.03]"
          />
        ) : (
          <span className="grid h-full place-items-center text-muted-foreground">
            <ImageOff className="size-8" />
          </span>
        )}
        {off > 0 && (
          <span className="absolute top-2.5 left-2.5 rounded-full bg-sale px-2 py-0.5 text-xs font-bold text-white">
            -{off}%
          </span>
        )}
        {!product.inStock && (
          <span className="absolute bottom-2.5 left-2.5 rounded-full bg-ocean-deep/85 px-2 py-0.5 text-xs font-semibold text-white">
            Out of stock
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1 px-0.5 pt-3">
        <Link href={href} className="hover:text-ocean">
          <h3 className="line-clamp-2 font-sans text-sm leading-snug font-semibold sm:text-[0.95rem]">{title}</h3>
          {subtitle && <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{subtitle}</p>}
        </Link>
        <p className="flex items-center gap-1 text-xs text-muted-foreground">
          <Stars rating={product.rating ?? 0} />
          {product.reviewCount > 0 ? (
            <span>
              <span className="font-semibold text-foreground">{product.rating?.toFixed(1)}</span> ({product.reviewCount})
            </span>
          ) : (
            <span>(0)</span>
          )}
        </p>
        <div className="mt-auto pt-2">
          {product.hasVariants && <p className="text-[0.7rem] font-medium text-muted-foreground">Starting from</p>}
          <div className="flex flex-wrap items-baseline gap-x-2">
            <span className="text-base font-bold text-ocean sm:text-lg">{formatPrice(effectivePrice(product))}</span>
            {off > 0 && <span className="text-xs text-muted-foreground line-through">{formatPrice(product.price)}</span>}
          </div>
          {off > 0 && (
            <p className="mt-0.5 hidden text-xs font-semibold text-sale sm:block">
              Save {formatPrice(product.price - effectivePrice(product))}
            </p>
          )}
          <ul className="mt-2 space-y-1 text-[0.72rem] leading-tight sm:text-xs">
            <li className={cn("flex items-center gap-1 font-semibold", product.inStock ? "text-emerald-700" : "text-rose-600")}>
              {product.inStock ? <CircleCheck className="size-3.5 shrink-0" /> : <CircleX className="size-3.5 shrink-0" />}
              {product.inStock ? "স্টকে আছে" : "স্টক নেই"}
            </li>
            {delivery && (
              <li className="flex items-start gap-1 text-muted-foreground">
                <Truck className="mt-px size-3.5 shrink-0 text-ocean" />
                <span>ঢাকা {delivery.inside} · বাইরে {delivery.outside}</span>
              </li>
            )}
            {product.sold > 0 && (
              <li className="flex items-center gap-1 text-muted-foreground">
                <ShoppingBag className="size-3.5 shrink-0" /> {product.sold} পিস বিক্রি
              </li>
            )}
          </ul>
        </div>
        <AddToCartButton product={product} />
      </div>
    </article>
  );
}

export function ProductGrid({ products, delivery }: { products: ProductCardData[]; delivery?: DeliveryTime }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 4} delivery={delivery} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-5 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i}>
          <div className="aspect-square animate-pulse rounded-xl bg-muted" />
          <div className="space-y-2 pt-3">
            <div className="h-4 w-4/5 animate-pulse rounded bg-muted" />
            <div className="h-3 w-1/2 animate-pulse rounded bg-muted" />
            <div className="h-5 w-1/3 animate-pulse rounded bg-muted" />
            <div className="h-9 animate-pulse rounded bg-muted" />
          </div>
        </div>
      ))}
    </div>
  );
}
