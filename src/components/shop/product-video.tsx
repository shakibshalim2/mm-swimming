import { PlayCircle } from "lucide-react";
import { isUploadedVideo, youtubeId } from "@/lib/video";

/** Product video under the photos: YouTube (privacy-enhanced embed) or our own uploaded file. */
export function ProductVideo({ url, title }: { url: string | null; title: string }) {
  const yt = youtubeId(url);
  if (!yt && !isUploadedVideo(url)) return null;
  return (
    <figure className="mt-4">
      <figcaption className="mb-2 flex items-center gap-1.5 text-sm font-semibold text-ocean-deep">
        <PlayCircle className="size-4 text-ocean" /> প্রোডাক্ট ভিডিও
      </figcaption>
      <div className="aspect-video overflow-hidden rounded-2xl bg-black ring-1 ring-border">
        {yt ? (
          <iframe
            src={`https://www.youtube-nocookie.com/embed/${yt}?rel=0`}
            title={`${title} — video`}
            loading="lazy"
            allow="accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen"
            referrerPolicy="strict-origin-when-cross-origin"
            className="size-full"
          />
        ) : (
          <video src={url!} controls preload="metadata" playsInline className="size-full">
            আপনার ব্রাউজারে ভিডিও চলছে না।
          </video>
        )}
      </div>
    </figure>
  );
}
