import type { Metadata } from "next";
import { PageHero } from "@/components/shop/page-hero";
import { WishlistView } from "@/components/shop/wishlist-view";

export const metadata: Metadata = {
  title: "Wishlist",
  description: "আপনার পছন্দের সেভ করা প্রোডাক্ট।",
  robots: { index: false, follow: true },
};

export default function WishlistPage() {
  return (
    <>
      <PageHero crumb="Wishlist" title="আমার উইশলিস্ট" subtitle="পছন্দের প্রোডাক্টগুলো এই ব্রাউজারে সেভ থাকে। দাম ও স্টক সবসময় আজকের।" />
      <div className="mx-auto max-w-7xl px-4 py-10 md:py-14">
        <WishlistView />
      </div>
    </>
  );
}
