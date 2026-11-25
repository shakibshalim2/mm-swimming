"use client";

import { useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Heart } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { useWishlist, type WishItem } from "@/lib/wishlist-store";

/** True after hydration, so saved hearts don't flash a server/client mismatch. */
const useMounted = () => useSyncExternalStore(() => () => {}, () => true, () => false);

/** Heart toggle on cards and product pages. */
export function WishlistButton({ item, className, size = "md" }: { item: WishItem; className?: string; size?: "sm" | "md" }) {
  const mounted = useMounted();
  const saved = useWishlist((s) => s.items.some((i) => i.id === item.id)) && mounted;
  const toggle = useWishlist((s) => s.toggle);
  const router = useRouter();
  return (
    <button
      type="button"
      aria-pressed={saved}
      aria-label={saved ? "উইশলিস্ট থেকে সরান" : "উইশলিস্টে রাখুন"}
      title={saved ? "উইশলিস্ট থেকে সরান" : "উইশলিস্টে রাখুন"}
      onClick={(e) => {
        e.preventDefault();
        e.stopPropagation();
        const now = toggle(item);
        toast.success(now ? "উইশলিস্টে রাখা হয়েছে" : "উইশলিস্ট থেকে সরানো হয়েছে", {
          action: now ? { label: "দেখুন", onClick: () => router.push("/wishlist") } : undefined,
        });
      }}
      className={cn(
        "grid place-items-center rounded-full bg-white/95 shadow-sm ring-1 ring-border transition hover:scale-105 hover:ring-rose-300 active:scale-95",
        size === "sm" ? "size-9" : "size-11",
        className,
      )}
    >
      <Heart className={cn(size === "sm" ? "size-[18px]" : "size-5", "transition-colors", saved ? "fill-rose-500 text-rose-500" : "text-ocean-deep")} />
    </button>
  );
}

/** Header heart with a count badge. */
export function WishlistLink() {
  const mounted = useMounted();
  const count = useWishlist((s) => s.items.length);
  return (
    <Link href="/wishlist" aria-label={`উইশলিস্ট${mounted && count ? ` (${count})` : ""}`} title="উইশলিস্ট" className="relative grid size-10 place-items-center rounded-full bg-shallow text-ocean transition-colors hover:bg-ocean hover:text-white">
      <Heart className="size-[18px]" />
      {mounted && count > 0 && (
        <span className="absolute -top-1 -right-1 grid min-w-5 place-items-center rounded-full bg-rose-500 px-1 text-[11px] font-bold text-white">{count}</span>
      )}
    </Link>
  );
}
