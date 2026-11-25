"use client";

import { useState, useTransition } from "react";
import { Loader2, Star } from "lucide-react";
import { toast } from "sonner";
import { submitReview } from "@/app/(shop)/account/actions";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { cn } from "@/lib/utils";

const LABELS = ["", "একদম ভালো না", "মোটামুটি", "ভালো", "খুব ভালো", "অসাধারণ"];

/** "Review দিন" on a delivered product: stars + a few words. */
export function ReviewButton({ orderItemId, productName }: { orderItemId: number; productName: string }) {
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [hover, setHover] = useState(0);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const shown = hover || rating;

  const submit = () =>
    start(async () => {
      setError(null);
      if (!rating) return setError("স্টার দিন");
      const r = await submitReview({ orderItemId, rating, text });
      if (!r.ok) return setError(r.error);
      toast.success(r.message ?? "ধন্যবাদ!");
      setOpen(false);
    });

  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="inline-flex h-9 items-center gap-1.5 rounded-full bg-amber-400 px-4 text-sm font-bold text-amber-950 transition hover:bg-amber-300">
        <Star className="size-4 fill-current" /> রিভিউ দিন
      </DialogTrigger>
      <DialogContent className="max-w-md">
        <DialogHeader>
          <DialogTitle className="font-display text-xl">প্রোডাক্ট কেমন লাগল?</DialogTitle>
          <DialogDescription className="line-clamp-2">{productName}</DialogDescription>
        </DialogHeader>
        <div className="flex flex-col items-center gap-1 py-2">
          <div className="flex gap-1" onMouseLeave={() => setHover(0)} role="radiogroup" aria-label="রেটিং">
            {[1, 2, 3, 4, 5].map((n) => (
              <button
                key={n}
                type="button"
                role="radio"
                aria-checked={rating === n}
                aria-label={`${n} স্টার`}
                onMouseEnter={() => setHover(n)}
                onClick={() => setRating(n)}
                className="rounded-md p-1 transition-transform hover:scale-110 focus-visible:ring-3 focus-visible:ring-ring/30 focus-visible:outline-none"
              >
                <Star className={cn("size-9", n <= shown ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")} />
              </button>
            ))}
          </div>
          <p className="h-5 font-bangla text-sm font-semibold text-amber-700">{LABELS[shown]}</p>
        </div>
        <div>
          <label htmlFor={`review-${orderItemId}`} className="mb-1.5 block text-sm font-semibold">আপনার মতামত</label>
          <textarea
            id={`review-${orderItemId}`}
            rows={4}
            maxLength={1000}
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="কোয়ালিটি, ডেলিভারি, ব্যবহারের অভিজ্ঞতা…"
            className="w-full rounded-xl border border-input bg-white px-3 py-2 text-base outline-none focus:border-ocean focus:ring-3 focus:ring-ring/20"
          />
          <p className="mt-1 text-right text-xs text-muted-foreground">{text.length}/1000</p>
        </div>
        {error && <p role="alert" className="rounded-lg bg-rose-50 px-3 py-2 font-bangla text-sm text-rose-700">{error}</p>}
        <Button type="button" size="lg" className="h-11 w-full font-bold" disabled={pending} onClick={submit}>
          {pending && <Loader2 className="animate-spin" />} রিভিউ পাঠান
        </Button>
        <p className="text-center font-bangla text-xs text-muted-foreground">যাচাইয়ের পর রিভিউটি প্রোডাক্ট পেজে দেখাবে।</p>
      </DialogContent>
    </Dialog>
  );
}
