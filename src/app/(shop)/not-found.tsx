import Link from "next/link";
import { SearchX } from "lucide-react";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export default function ShopNotFound() {
  return (
    <div className="mx-auto flex max-w-xl flex-col items-center px-4 py-20 text-center">
      <SearchX className="size-14 text-ocean/60" />
      <h1 className="mt-4 font-bangla text-2xl font-bold text-ocean-deep">পেজটি পাওয়া যায়নি</h1>
      <p className="mt-2 font-bangla text-muted-foreground">
        প্রোডাক্টটি সরিয়ে ফেলা হয়েছে অথবা লিংকটি ভুল।
      </p>
      <div className="mt-6 flex gap-3">
        <Link href="/products" className={cn(buttonVariants({ size: "lg" }), "h-11 px-5 font-bold")}>সব প্রোডাক্ট</Link>
        <Link href="/" className={cn(buttonVariants({ variant: "outline", size: "lg" }), "h-11 px-5 font-bold")}>Home</Link>
      </div>
    </div>
  );
}
