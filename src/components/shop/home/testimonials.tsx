import Image from "next/image";
import { connection } from "next/server";
import { Quote, Star } from "lucide-react";
import { getTestimonials } from "@/lib/pages";

/** Real customer reviews from Admin → Testimonials. Renders nothing until there are some. */
export async function Testimonials() {
  await connection();
  const items = await getTestimonials();
  if (!items.length) return null;
  return (
    <section className="mx-auto max-w-7xl px-4 py-14 md:py-20" aria-labelledby="reviews-heading">
      <h2 id="reviews-heading" className="font-display text-3xl font-bold text-ocean-deep md:text-4xl">
        কাস্টমাররা যা বলছেন
      </h2>
      <ul className="-mx-4 mt-8 flex snap-x snap-mandatory scroll-px-4 gap-4 overflow-x-auto px-4 pb-2 [scrollbar-width:none] md:mx-0 md:grid md:grid-cols-2 md:overflow-visible md:px-0 lg:grid-cols-3">
        {items.map((t) => (
          <li key={t.id} className="w-[85%] shrink-0 snap-start rounded-2xl bg-white p-5 ring-1 ring-border/70 md:w-auto">
            <div className="flex items-center justify-between">
              <span className="flex gap-0.5" aria-label={`${t.rating} / 5`}>
                {Array.from({ length: 5 }, (_, i) => (
                  <Star key={i} className={i < t.rating ? "size-4 fill-amber-400 text-amber-400" : "size-4 text-muted-foreground/30"} />
                ))}
              </span>
              <Quote className="size-6 text-aqua" aria-hidden="true" />
            </div>
            <p className="mt-3 font-bangla leading-relaxed text-foreground/85">{t.text}</p>
            <div className="mt-4 flex items-center gap-3">
              {t.photo ? (
                <span className="relative size-10 overflow-hidden rounded-full">
                  <Image src={t.photo} alt="" fill sizes="40px" className="object-cover" />
                </span>
              ) : (
                <span className="grid size-10 place-items-center rounded-full bg-shallow font-bold text-ocean">{t.name.slice(0, 1)}</span>
              )}
              <div>
                <p className="font-semibold text-ocean-deep">{t.name}</p>
                {t.place && <p className="text-xs text-muted-foreground">{t.place}</p>}
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  );
}
