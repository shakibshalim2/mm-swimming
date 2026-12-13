"use client";

import { useState } from "react";
import Image from "next/image";
import { Check, EyeOff, Loader2, MessageSquareReply, Star, Trash2 } from "lucide-react";
import { deleteReview, replyReview, setReviewStatus } from "@/app/admin/actions/reviews";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "../confirm-button";
import { Card, inputClass } from "../ui";
import { useAdminLang, useT } from "../prefs";
import { useAction } from "../use-action";

export type AdminReview = {
  id: number;
  status: "PENDING" | "APPROVED" | "HIDDEN";
  rating: number;
  text: string;
  reply: string | null;
  date: string;
  customer: string;
  phone: string;
  product: string;
  productSlug: string;
  image: string | null;
  orderNumber: string;
};

const BADGE = {
  PENDING: "bg-amber-50 text-amber-800 ring-amber-200",
  APPROVED: "bg-emerald-50 text-emerald-700 ring-emerald-200",
  HIDDEN: "bg-muted text-muted-foreground ring-border",
} as const;
const LABEL = {
  PENDING: { en: "Waiting", bn: "অপেক্ষমাণ" },
  APPROVED: { en: "On the website", bn: "ওয়েবসাইটে দেখাচ্ছে" },
  HIDDEN: { en: "Hidden", bn: "লুকানো" },
} as const;

export function ReviewCard({ r, canDelete }: { r: AdminReview; canDelete: boolean }) {
  const [reply, setReply] = useState(r.reply ?? "");
  const [replying, setReplying] = useState(false);
  const { run, pending, busy } = useAction();
  const t = useT();
  const lang = useAdminLang();

  return (
    <Card className="flex h-full flex-col p-4">
      <div className="flex items-start gap-3">
        <span className="relative size-12 shrink-0 overflow-hidden rounded-lg border bg-white">
          {r.image && <Image src={r.image} alt="" fill sizes="48px" className="object-contain p-0.5" />}
        </span>
        <div className="min-w-0 flex-1">
          <a href={`/products/${r.productSlug}`} target="_blank" rel="noreferrer" className="line-clamp-1 text-sm font-semibold hover:text-ocean">{r.product}</a>
          <p className="text-xs text-muted-foreground">
            {r.customer} · {r.phone} · {r.orderNumber}
          </p>
        </div>
        <span className={cn("shrink-0 rounded-full px-2 py-0.5 text-xs font-semibold ring-1", BADGE[r.status])}>{LABEL[r.status][lang]}</span>
      </div>
      <div className="mt-3 flex items-center gap-2">
        <span className="inline-flex" aria-label={t(`${r.rating} stars`, `${r.rating} স্টার`)}>
          {[1, 2, 3, 4, 5].map((i) => (
            <Star key={i} className={cn("size-4", i <= r.rating ? "fill-amber-400 text-amber-400" : "text-muted-foreground/30")} />
          ))}
        </span>
        <span className="text-xs text-muted-foreground">{r.date}</span>
      </div>
      <p className="mt-2 flex-1 font-bangla text-sm whitespace-pre-line text-foreground/85">{r.text}</p>
      {r.reply && !replying && <p className="mt-2 rounded-lg bg-shallow/60 p-2 font-bangla text-sm"><span className="font-semibold text-ocean-deep">{t("Your reply", "আপনার উত্তর")}: </span>{r.reply}</p>}
      {replying && (
        <div className="mt-2 space-y-2">
          <textarea rows={3} maxLength={600} value={reply} onChange={(e) => setReply(e.target.value)} placeholder={t("Write a thank-you reply (everyone will see it)", "ধন্যবাদ জানিয়ে উত্তর লিখুন (সবাই দেখবে)")} className={cn(inputClass, "h-auto py-2 font-bangla")} aria-label="উত্তর" />
          <div className="flex gap-2">
            <Button type="button" size="sm" disabled={pending} onClick={() => run("reply", () => replyReview({ id: r.id, reply }), () => setReplying(false))}>
              {busy("reply") && <Loader2 className="animate-spin" />} {t("Save", "সেভ")}
            </Button>
            <Button type="button" size="sm" variant="outline" onClick={() => setReplying(false)}>{t("Cancel", "বাতিল")}</Button>
          </div>
        </div>
      )}
      <div className="mt-3 flex flex-wrap gap-2 border-t pt-3">
        {r.status !== "APPROVED" && (
          <Button type="button" size="sm" disabled={pending} onClick={() => run("ok", () => setReviewStatus(r.id, "APPROVED"))} className="bg-emerald-600 hover:bg-emerald-700">
            {busy("ok") ? <Loader2 className="animate-spin" /> : <Check />} {t("Approve", "অনুমোদন")}
          </Button>
        )}
        {r.status !== "HIDDEN" && (
          <Button type="button" size="sm" variant="outline" disabled={pending} onClick={() => run("hide", () => setReviewStatus(r.id, "HIDDEN"))}>
            {busy("hide") ? <Loader2 className="animate-spin" /> : <EyeOff />} {t("Hide", "লুকান")}
          </Button>
        )}
        {!replying && (
          <Button type="button" size="sm" variant="outline" onClick={() => setReplying(true)}>
            <MessageSquareReply /> {r.reply ? t("Edit reply", "উত্তর এডিট") : t("Reply", "উত্তর দিন")}
          </Button>
        )}
        {canDelete && (
          <span className="ml-auto">
            <ConfirmButton title={t("Delete this review?", "রিভিউ ডিলিট করবেন?")} description={t("The customer can then review again. To only take it off the site, use “Hide”.", "ডিলিট করলে কাস্টমার চাইলে আবার রিভিউ দিতে পারবে। শুধু সরাতে চাইলে “লুকান” ব্যবহার করুন।")} onConfirm={() => run("del", () => deleteReview(r.id))} disabled={pending}>
              <Trash2 />
            </ConfirmButton>
          </span>
        )}
      </div>
    </Card>
  );
}
