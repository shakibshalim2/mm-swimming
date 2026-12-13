"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageUp, Loader2, RotateCcw, Save } from "lucide-react";
import { toast } from "sonner";
import { saveHomeGallery } from "@/app/admin/actions/pages";
import { Button } from "@/components/ui/button";
import { DEFAULT_GALLERY, SLOT_HINT, SLOT_HINT_EN, type GallerySlot } from "@/config/home-gallery";
import { Card, inputClass, labelClass } from "../ui";
import { useT } from "../prefs";
import { uploadImage, useAction } from "../use-action";

/** Home page "যে ধরনের কাজ করি" photos: replace each photo, title and line. */
export function GalleryEditor({ initial }: { initial: GallerySlot[] }) {
  const [items, setItems] = useState(initial);
  const [uploading, setUploading] = useState<number | null>(null);
  const { run, pending, busy } = useAction();
  const t = useT();
  const dirty = JSON.stringify(items) !== JSON.stringify(initial);

  const update = (slot: number, patch: Partial<GallerySlot>) => setItems((list) => list.map((it) => (it.slot === slot ? { ...it, ...patch } : it)));

  const upload = async (slot: number, file: File | undefined) => {
    if (!file) return;
    setUploading(slot);
    try {
      update(slot, { image: await uploadImage(file, "gallery") });
      toast.success(t("Photo uploaded. Don't forget to save.", "ছবি আপলোড হয়েছে। সেভ করতে ভুলবেন না।"));
    } catch (e) {
      toast.error(e instanceof Error ? e.message : t("Upload failed", "আপলোড হয়নি"));
    } finally {
      setUploading(null);
    }
  };

  return (
    <div>
      <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        {items.map((it, i) => (
          <li key={it.slot}>
            <Card className="overflow-hidden">
              <div className="relative aspect-[16/10] bg-muted">
                <Image src={it.image} alt="" fill sizes="(max-width: 640px) 100vw, 33vw" className="object-cover" />
                <span className="absolute top-2 left-2 rounded-full bg-ocean-deep/80 px-2 py-0.5 text-xs font-semibold text-white">
                  {t("Photo", "ছবি")} {i + 1} · {t(SLOT_HINT_EN[i], SLOT_HINT[i])}
                </span>
                <label className="absolute right-2 bottom-2 inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-white px-3 py-1.5 text-sm font-semibold text-ocean-deep shadow hover:bg-shallow">
                  {uploading === it.slot ? <Loader2 className="size-4 animate-spin" /> : <ImageUp className="size-4" />}
                  {t("Change photo", "ছবি বদলান")}
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    disabled={uploading !== null}
                    onChange={(e) => {
                      void upload(it.slot, e.target.files?.[0]);
                      e.target.value = "";
                    }}
                  />
                </label>
              </div>
              <div className="space-y-3 p-4">
                <div>
                  <label className={labelClass} htmlFor={`g-title-${it.slot}`}>{t("Title", "শিরোনাম")}</label>
                  <input id={`g-title-${it.slot}`} value={it.title} maxLength={60} onChange={(e) => update(it.slot, { title: e.target.value })} className={inputClass} />
                </div>
                <div>
                  <label className={labelClass} htmlFor={`g-text-${it.slot}`}>{t("Short line", "ছোট লাইন")}</label>
                  <input id={`g-text-${it.slot}`} value={it.text} maxLength={120} onChange={(e) => update(it.slot, { text: e.target.value })} className={inputClass} />
                </div>
                {it.image !== DEFAULT_GALLERY[i].image && (
                  <button
                    type="button"
                    onClick={() => update(it.slot, { image: DEFAULT_GALLERY[i].image })}
                    className="inline-flex items-center gap-1 text-sm font-semibold text-muted-foreground hover:text-ocean"
                  >
                    <RotateCcw className="size-3.5" /> {t("Bring back the original photo", "আগের ছবি ফিরিয়ে আনুন")}
                  </button>
                )}
              </div>
            </Card>
          </li>
        ))}
      </ul>

      {/* Save bar: sticks to the bottom while there are unsaved changes */}
      <div className="sticky bottom-20 z-20 mt-5 flex flex-wrap items-center justify-end gap-3 rounded-2xl bg-white/95 p-3 shadow-lg ring-1 ring-border backdrop-blur lg:bottom-4">
        <p className="mr-auto font-bangla text-sm text-muted-foreground">{dirty ? t("Changes not saved", "পরিবর্তন সেভ করা হয়নি") : t("Everything is saved", "সব সেভ করা আছে")}</p>
        <Button
          type="button"
          disabled={pending || !dirty || uploading !== null}
          onClick={() => run("save", () => saveHomeGallery(items))}
          className="h-10 px-5"
        >
          {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save photos", "ছবি সেভ করুন")}
        </Button>
      </div>
    </div>
  );
}
