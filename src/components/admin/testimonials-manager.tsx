"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageUp, Loader2, PencilLine, Plus, Save, Star, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { deleteTestimonial, saveTestimonial } from "@/app/admin/actions/testimonials";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { useT } from "./prefs";
import { Card, inputClass, labelClass } from "./ui";
import { uploadImage, useAction } from "./use-action";

export type Review = { id: number | null; name: string; place: string; text: string; rating: number; photo: string | null; isActive: boolean; sortOrder: number };
const blank: Review = { id: null, name: "", place: "", text: "", rating: 5, photo: null, isActive: true, sortOrder: 0 };

function Stars({ n, onPick }: { n: number; onPick?: (n: number) => void }) {
  const tr = useT();
  return (
    <span className="inline-flex gap-0.5" aria-label={tr(`${n} stars`, `${n} স্টার`)}>
      {[1, 2, 3, 4, 5].map((i) => (
        <button key={i} type="button" disabled={!onPick} onClick={() => onPick?.(i)} className="disabled:cursor-default" aria-label={tr(`${i} stars`, `${i} স্টার`)}>
          <Star className={cn("size-4", i <= n ? "fill-amber-400 text-amber-400" : "text-muted-foreground/40")} />
        </button>
      ))}
    </span>
  );
}

/** Add / edit / hide / delete customer reviews shown on the home page. */
export function TestimonialsManager({ items, canDelete }: { items: Review[]; canDelete: boolean }) {
  const [edit, setEdit] = useState<Review | null>(null);
  const [uploading, setUploading] = useState(false);
  const { run, pending, busy } = useAction();
  const tr = useT();

  const upload = async (file?: File) => {
    if (!file || !edit) return;
    setUploading(true);
    try {
      setEdit({ ...edit, photo: await uploadImage(file, "gallery") });
    } catch (e) {
      toast.error(e instanceof Error ? e.message : tr("Upload failed", "আপলোড হয়নি"));
    } finally {
      setUploading(false);
    }
  };

  const form = edit && (
    <Card className="mb-4 space-y-3 p-4 md:p-5">
      <div className="flex items-center justify-between">
        <p className="font-bold text-ocean-deep">{edit.id ? tr("Edit testimonial", "রিভিউ এডিট") : tr("New testimonial", "নতুন রিভিউ")}</p>
        <button type="button" onClick={() => setEdit(null)} className="grid size-8 place-items-center rounded-lg hover:bg-muted" aria-label={tr("Close", "বন্ধ")}>
          <X className="size-4" />
        </button>
      </div>
      <div className="grid gap-3 sm:grid-cols-2">
        <div>
          <label className={labelClass} htmlFor="r-name">{tr("Name", "নাম")}</label>
          <input id="r-name" value={edit.name} maxLength={80} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="r-place">{tr("Place / organisation", "জায়গা / প্রতিষ্ঠান")}</label>
          <input id="r-place" value={edit.place} maxLength={80} placeholder={tr("e.g. Gulshan, Dhaka", "যেমন: গুলশান, ঢাকা")} onChange={(e) => setEdit({ ...edit, place: e.target.value })} className={inputClass} />
        </div>
      </div>
      <div>
        <label className={labelClass} htmlFor="r-text">{tr("What they said", "রিভিউ")}</label>
        <textarea id="r-text" value={edit.text} maxLength={600} rows={4} onChange={(e) => setEdit({ ...edit, text: e.target.value })} className={cn(inputClass, "h-auto py-2")} />
      </div>
      <div className="flex flex-wrap items-center gap-4">
        <Stars n={edit.rating} onPick={(rating) => setEdit({ ...edit, rating })} />
        <label className="flex items-center gap-2 text-sm font-semibold">
          <Switch checked={edit.isActive} onCheckedChange={(isActive) => setEdit({ ...edit, isActive })} /> {tr("Show on website", "ওয়েবসাইটে দেখাও")}
        </label>
        <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg border px-3 py-1.5 text-sm font-semibold hover:bg-muted">
          {uploading ? <Loader2 className="size-4 animate-spin" /> : <ImageUp className="size-4" />} {edit.photo ? tr("Change photo", "ছবি বদলান") : tr("Photo (optional)", "ছবি (ঐচ্ছিক)")}
          <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" onChange={(e) => void upload(e.target.files?.[0])} />
        </label>
        {edit.photo && (
          <span className="relative size-10 overflow-hidden rounded-full">
            <Image src={edit.photo} alt="" fill sizes="40px" className="object-cover" />
          </span>
        )}
      </div>
      <Button type="button" disabled={pending || uploading} onClick={() => run("save", () => saveTestimonial(edit), () => setEdit(null))}>
        {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {tr("Save", "সেভ")}
      </Button>
    </Card>
  );

  return (
    <>
      {!edit && (
        <Button type="button" className="mb-4" onClick={() => setEdit({ ...blank, sortOrder: items.length })}>
          <Plus /> {tr("New testimonial", "নতুন রিভিউ")}
        </Button>
      )}
      {form}
      {items.length === 0 ? (
        <Card className="p-10 text-center font-bangla text-muted-foreground">{tr("No testimonials yet. Add real customer words and they show on the home page.", "এখনো কোনো রিভিউ নেই। কাস্টমারের আসল মতামত যোগ করলে হোমপেজে দেখাবে।")}</Card>
      ) : (
        <ul className="grid gap-3 md:grid-cols-2 2xl:grid-cols-3">
          {items.map((t) => (
            <li key={t.id}>
              <Card className={cn("flex h-full flex-col p-4", !t.isActive && "opacity-60")}>
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <p className="font-semibold text-ocean-deep">{t.name}</p>
                    {t.place && <p className="text-xs text-muted-foreground">{t.place}</p>}
                  </div>
                  <Stars n={t.rating} />
                </div>
                <p className="mt-2 line-clamp-4 flex-1 font-bangla text-sm text-foreground/80">{t.text}</p>
                <div className="mt-3 flex items-center gap-2">
                  {!t.isActive && <span className="mr-auto rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">{tr("Hidden", "লুকানো")}</span>}
                  <button type="button" onClick={() => setEdit(t)} className="ml-auto grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100" aria-label={tr("Edit", "এডিট")}>
                    <PencilLine className="size-4" />
                  </button>
                  {canDelete && (
                    <ConfirmButton title={tr("Delete this testimonial?", "রিভিউ ডিলিট করবেন?")} description={t.name} onConfirm={() => run(`del-${t.id}`, () => deleteTestimonial(t.id))} disabled={pending} size="sm">
                      <Trash2 />
                    </ConfirmButton>
                  )}
                </div>
              </Card>
            </li>
          ))}
        </ul>
      )}
    </>
  );
}
