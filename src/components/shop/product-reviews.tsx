import Link from "next/link";
import { BadgeCheck, MessageSquareQuote, Store } from "lucide-react";
import type { PublicReview } from "@/lib/catalog";
import { Stars } from "./product-card";

const dateFmt = new Intl.DateTimeFormat("bn-BD", { day: "numeric", month: "long", year: "numeric", timeZone: "Asia/Dhaka" });

/** Rating summary + approved reviews from verified buyers. */
export function ProductReviews({ items, stars, rating, count }: { items: PublicReview[]; stars: number[]; rating: number | null; count: number }) {
  return (
    <section id="reviews" className="mt-12 scroll-mt-40" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="mb-5 font-display text-2xl font-bold text-ocean-deep">
        কাস্টমার রিভিউ {count > 0 && <span className="text-lg font-semibold text-muted-foreground">({count})</span>}
      </h2>
      <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
        <div className="h-fit rounded-3xl bg-white p-5 ring-1 ring-border">
          <p className="font-display text-5xl font-bold text-ocean-deep">{rating ? rating.toFixed(1) : "—"}</p>
          <Stars rating={rating ?? 0} className="mt-1 [&_svg]:size-5" />
          <p className="mt-1 text-sm text-muted-foreground">{count > 0 ? `${count} টি রিভিউ` : "এখনো রিভিউ নেই"}</p>
          <ul className="mt-4 space-y-1.5">
            {stars.map((n, i) => {
              const star = 5 - i;
              const pct = count ? Math.round((n / count) * 100) : 0;
              return (
                <li key={star} className="flex items-center gap-2 text-xs">
                  <span className="w-3 font-semibold">{star}</span>
                  <span className="h-2 flex-1 overflow-hidden rounded-full bg-muted">
                    <span className="block h-full rounded-full bg-amber-400" style={{ width: `${pct}%` }} />
                  </span>
                  <span className="w-6 text-right text-muted-foreground">{n}</span>
                </li>
              );
            })}
          </ul>
          <p className="mt-4 rounded-2xl bg-shallow/60 p-3 font-bangla text-xs text-muted-foreground">
            শুধু যারা এই প্রোডাক্ট কিনে হাতে পেয়েছেন তারাই রিভিউ দিতে পারেন —{" "}
            <Link href="/account" className="font-semibold text-ocean hover:underline">আমার অ্যাকাউন্ট</Link> থেকে।
          </p>
        </div>

        {items.length === 0 ? (
          <div className="grid place-items-center rounded-3xl border-2 border-dashed p-10 text-center">
            <MessageSquareQuote className="size-8 text-ocean/50" />
            <p className="mt-2 font-bangla text-muted-foreground">প্রথম রিভিউটি আপনার হতে পারে — কিনে ব্যবহার করে জানান কেমন লাগল।</p>
          </div>
        ) : (
          <ul className="space-y-3">
            {items.map((r) => (
              <li key={r.id} className="rounded-3xl bg-white p-5 ring-1 ring-border">
                <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                  <span className="grid size-9 place-items-center rounded-full bg-ocean font-bold text-white">{r.name.slice(0, 1).toUpperCase()}</span>
                  <span>
                    <span className="block font-semibold">{r.name}</span>
                    <span className="flex items-center gap-1 text-xs font-medium text-emerald-700">
                      <BadgeCheck className="size-3.5" /> যাচাইকৃত ক্রেতা
                    </span>
                  </span>
                  <span className="ml-auto text-right">
                    <Stars rating={r.rating} />
                    <time dateTime={r.date} className="block text-xs text-muted-foreground">{dateFmt.format(new Date(r.date))}</time>
                  </span>
                </div>
                <p className="mt-3 font-bangla whitespace-pre-line text-foreground/85">{r.text}</p>
                {r.reply && (
                  <div className="mt-3 rounded-2xl bg-shallow/60 p-3 text-sm">
                    <p className="flex items-center gap-1.5 font-semibold text-ocean-deep">
                      <Store className="size-4" /> MM Swimming-এর উত্তর
                    </p>
                    <p className="mt-1 font-bangla text-foreground/80">{r.reply}</p>
                  </div>
                )}
              </li>
            ))}
          </ul>
        )}
      </div>
    </section>
  );
}
