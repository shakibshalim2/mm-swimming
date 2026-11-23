import Image from "next/image";
import Link from "next/link";
import { ImageOff } from "lucide-react";
import type { ProductCardData } from "@/lib/catalog";
import { discountPercent, effectivePrice, formatPrice, splitProductName } from "@/lib/format";
import { AddToCartButton } from "./add-to-cart-button";

export function ProductCard({ product, priority = false }: { product: ProductCardData; priority?: boolean }) {
  const { title, subtitle } = splitProductName(product.name);
  const off = discountPercent(product);
  const href = `/products/${product.slug}`;

  return (
    <article className="group flex flex-col overflow-hidden rounded-md border bg-card transition-shadow hover:shadow-lg hover:shadow-ocean/10">
      <Link href={href} className="relative block aspect-square bg-white" aria-label={title}>
        {product.image ? (
          <Image
            src={product.image}
            alt={title}
            fill
            priority={priority}
            sizes="(max-width: 640px) 50vw, (max-width: 1024px) 33vw, 25vw"
            className="object-contain p-3 transition-transform duration-300 group-hover:scale-105"
          />
        ) : (
          <span className="grid h-full place-items-center text-muted-foreground">
            <ImageOff className="size-8" />
          </span>
        )}
        {off > 0 && (
          <span className="absolute top-2 left-2 rounded-sm bg-sale px-1.5 py-0.5 text-xs font-bold text-white">
            -{off}%
          </span>
        )}
        {!product.inStock && (
          <span className="absolute top-2 right-2 rounded-sm bg-foreground/80 px-1.5 py-0.5 text-xs font-semibold text-white">
            Out of stock
          </span>
        )}
      </Link>
      <div className="flex flex-1 flex-col gap-1 border-t p-3">
        <Link href={href} className="hover:text-ocean">
          <h3 className="line-clamp-2 text-sm leading-snug font-bold">{title}</h3>
          {subtitle && <p className="mt-0.5 line-clamp-1 text-xs text-muted-foreground">{subtitle}</p>}
        </Link>
        <div className="mt-auto pt-2">
          {off > 0 && (
            <p className="text-xs text-muted-foreground line-through">{formatPrice(product.price)}</p>
          )}
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-base font-extrabold text-ocean-deep">
              {product.hasVariants && <span className="mr-1 text-xs font-medium text-muted-foreground">from</span>}
              {formatPrice(effectivePrice(product))}
            </span>
            {off > 0 && (
              <span className="rounded-sm border px-1.5 py-0.5 text-[0.68rem] font-semibold text-sale">
                Save {formatPrice(product.price - effectivePrice(product))}
              </span>
            )}
          </div>
        </div>
        <AddToCartButton product={product} />
      </div>
    </article>
  );
}

export function ProductGrid({ products }: { products: ProductCardData[] }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {products.map((p, i) => (
        <ProductCard key={p.id} product={p} priority={i < 4} />
      ))}
    </div>
  );
}

export function ProductGridSkeleton({ count = 8 }: { count?: number }) {
  return (
    <div className="grid grid-cols-2 gap-3 sm:gap-4 md:grid-cols-3 lg:grid-cols-4">
      {Array.from({ length: count }, (_, i) => (
        <div key={i} className="overflow-hidden rounded-md border bg-card">
          <div className="aspect-square animate-pulse bg-muted" />
          <div className="space-y-2 p-3">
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
