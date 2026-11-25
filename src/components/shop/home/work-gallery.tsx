import { Suspense } from "react";
import Image from "next/image";
import { connection } from "next/server";
import {
  DEFAULT_GALLERY,
  SLOT_LAYOUT,
  type GallerySlot,
} from "@/config/home-gallery";
import { getHomeGallery } from "@/lib/pages";
import { cn } from "@/lib/utils";

function Tiles({
  items,
  skeleton,
}: {
  items: GallerySlot[];
  skeleton?: boolean;
}) {
  return (
    <ul className="mt-10 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-3 lg:grid-rows-[repeat(3,minmax(15rem,auto))]">
      {items.map((it, i) => (
        <li
          key={it.slot}
          className={cn(
            "group relative overflow-hidden rounded-2xl bg-shallow",
            skeleton && "animate-pulse",
            SLOT_LAYOUT[i],
          )}
        >
          {skeleton ? null : (
            <Image
              src={it.image}
              alt={it.title}
              fill
              sizes={
                i === 0
                  ? "(max-width: 1024px) 100vw, 66vw"
                  : "(max-width: 640px) 50vw, 33vw"
              }
              className="object-cover transition-transform duration-700 ease-out group-hover:scale-[1.04]"
            />
          )}
          <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-ocean-deep/90 via-ocean-deep/45 to-transparent p-3 pt-12 text-white sm:p-5 sm:pt-16">
            <h3 className="text-base leading-snug font-semibold sm:text-xl">
              {it.title}
            </h3>
            {it.text && (
              <p className="mt-1 hidden font-bangla text-sm text-white/85 sm:block">
                {it.text}
              </p>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

async function SavedTiles() {
  await connection();
  return <Tiles items={await getHomeGallery()} />;
}

/** Photo grid of the kinds of work the company does (photos editable in Admin → Pages & Photos). */
export function WorkGallery() {
  return (
    <section
      className="mx-auto max-w-7xl px-4 py-14 md:py-20"
      aria-labelledby="work-heading"
    >
      <div className="max-w-2xl">
        <h2
          id="work-heading"
          className="font-display text-3xl font-bold text-ocean-deep md:text-4xl"
        >
          যে ধরনের কাজ করি
        </h2>
        <p className="mt-3 font-bangla text-lg text-muted-foreground">
          ছোট বাড়ির পুল থেকে রিসোর্টের বড় পুল, ফোয়ারা আর পানি বিশুদ্ধ করার প্লান্ট
          পর্যন্ত।
        </p>
      </div>
      <Suspense fallback={<Tiles items={DEFAULT_GALLERY} skeleton />}>
        <SavedTiles />
      </Suspense>
    </section>
  );
}
