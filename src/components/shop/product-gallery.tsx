"use client";

import { useState } from "react";
import Image from "next/image";
import { ImageOff } from "lucide-react";
import { cn } from "@/lib/utils";

export function ProductGallery({ images, alt }: { images: string[]; alt: string }) {
  const [active, setActive] = useState(0);
  const current = images[active];

  return (
    <div className="md:sticky md:top-36 md:self-start">
      <div className="relative aspect-square overflow-hidden rounded-2xl bg-shallow">
        {current ? (
          <Image
            src={current}
            alt={alt}
            fill
            priority
            sizes="(max-width: 768px) 100vw, 50vw"
            className="object-contain p-5 mix-blend-multiply"
          />
        ) : (
          <span className="grid h-full place-items-center text-muted-foreground">
            <ImageOff className="size-10" />
          </span>
        )}
      </div>
      {images.length > 1 && (
        <ul className="mt-3 grid grid-cols-5 gap-2">
          {images.map((src, i) => (
            <li key={src}>
              <button
                type="button"
                onClick={() => setActive(i)}
                className={cn(
                  "relative block aspect-square w-full overflow-hidden rounded-sm border-2 bg-white",
                  i === active ? "border-ocean" : "border-transparent hover:border-border",
                )}
                aria-label={`Show image ${i + 1}`}
                aria-current={i === active}
              >
                <Image src={src} alt="" fill sizes="96px" className="object-contain p-1" />
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
