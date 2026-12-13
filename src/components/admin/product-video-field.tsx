"use client";

import { useRef, useState } from "react";
import { Film, Link2, Loader2, Trash2, Upload } from "lucide-react";
import { toast } from "sonner";
import { youtubeId } from "@/lib/video";
import { cn } from "@/lib/utils";
import { useT } from "./prefs";
import { Card, inputClass, labelClass } from "./ui";

const MAX_MB = 60;

/** Product video: paste a YouTube link, or upload an MP4/WebM to the VPS. */
export function ProductVideoField({ value, onChange, onBusy }: { value: string; onChange: (v: string) => void; onBusy?: (busy: boolean) => void }) {
  const input = useRef<HTMLInputElement>(null);
  const [progress, setProgress] = useState<number | null>(null);
  const t = useT();
  const yt = youtubeId(value);
  const uploaded = value.startsWith("/uploads/videos/");

  const upload = (file?: File) => {
    if (!file) return;
    if (!["video/mp4", "video/webm"].includes(file.type)) return toast.error(t("Only MP4 or WebM videos", "শুধু MP4 বা WebM ভিডিও দিন"));
    if (file.size > MAX_MB * 1024 * 1024) return toast.error(t(`The video must be under ${MAX_MB} MB. Put bigger videos on YouTube and paste the link.`, `ভিডিও ${MAX_MB} MB-এর কম হতে হবে। বড় ভিডিও YouTube-এ দিয়ে লিংক বসান।`));
    // XHR (not fetch) so the admin sees upload progress
    const xhr = new XMLHttpRequest();
    xhr.open("POST", "/api/media/video");
    xhr.setRequestHeader("Content-Type", file.type);
    xhr.upload.onprogress = (e) => e.lengthComputable && setProgress(Math.round((e.loaded / e.total) * 100));
    xhr.onloadend = () => {
      setProgress(null);
      onBusy?.(false);
      let json: { url?: string; error?: string } = {};
      try {
        json = JSON.parse(xhr.responseText);
      } catch {}
      if (xhr.status === 200 && json.url) {
        onChange(json.url);
        toast.success(t("Video uploaded", "ভিডিও আপলোড হয়েছে"));
      } else toast.error(json.error || t("Video upload failed", "ভিডিও আপলোড হয়নি"));
    };
    setProgress(0);
    onBusy?.(true);
    xhr.send(file);
  };

  return (
    <Card className="p-4 md:p-5">
      <div className="mb-3 flex items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold text-ocean-deep">
          <Film className="size-4 text-ocean" /> {t("Video", "ভিডিও")}
        </h2>
        <span className="text-xs text-muted-foreground">{t("Optional: shows under the photos on the product page", "ঐচ্ছিক: প্রোডাক্ট পেজে ছবির নিচে দেখাবে")}</span>
      </div>
      <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-end">
        <div>
          <label className={labelClass} htmlFor="p-video">{t("YouTube link", "YouTube লিংক")}</label>
          <div className="relative">
            <Link2 className="absolute top-1/2 left-3 size-4 -translate-y-1/2 text-red-600" />
            <input
              id="p-video"
              value={uploaded ? "" : value}
              placeholder={uploaded ? t("An uploaded video is set", "আপলোড করা ভিডিও আছে") : "https://youtu.be/…"}
              onChange={(e) => onChange(e.target.value.trim())}
              className={cn(inputClass, "pl-9")}
              disabled={progress !== null}
            />
          </div>
        </div>
        <button
          type="button"
          onClick={() => input.current?.click()}
          disabled={progress !== null}
          className="inline-flex h-10 items-center justify-center gap-2 rounded-lg border-2 border-dashed px-4 text-sm font-semibold text-muted-foreground hover:border-ocean hover:text-ocean disabled:opacity-60"
        >
          {progress !== null ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
          {progress !== null ? t(`Uploading ${progress}%`, `আপলোড ${progress}%`) : t(`Or upload a video (MP4, up to ${MAX_MB}MB)`, `অথবা ভিডিও আপলোড (MP4, ${MAX_MB}MB পর্যন্ত)`)}
        </button>
        <input ref={input} type="file" accept="video/mp4,video/webm" hidden onChange={(e) => { upload(e.target.files?.[0]); e.target.value = ""; }} />
      </div>
      {progress !== null && (
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-muted" role="progressbar" aria-valuenow={progress} aria-valuemin={0} aria-valuemax={100}>
          <div className="h-full bg-ocean transition-[width]" style={{ width: `${progress}%` }} />
        </div>
      )}
      {value && progress === null && (
        <div className="mt-3 flex items-start gap-3">
          <div className="aspect-video w-full max-w-xs overflow-hidden rounded-lg bg-black">
            {uploaded ? (
              <video src={value} controls preload="metadata" className="size-full" />
            ) : yt ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="YouTube preview" className="size-full object-cover" />
            ) : (
              <p className="grid size-full place-items-center p-3 text-center text-xs text-white/80">{t("This link is not a YouTube video", "লিংকটি YouTube ভিডিওর নয়")}</p>
            )}
          </div>
          <button type="button" onClick={() => onChange("")} className="inline-flex items-center gap-1 rounded-lg px-2 py-1 text-sm font-semibold text-destructive hover:bg-destructive/10">
            <Trash2 className="size-4" /> {t("Remove", "সরান")}
          </button>
        </div>
      )}
    </Card>
  );
}
