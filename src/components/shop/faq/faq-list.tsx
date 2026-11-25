import { Plus } from "lucide-react";
import type { Faq } from "@/config/faqs";

/** Accordion built on <details>, so it works without JavaScript. */
export function FaqList({ items }: { items: Faq[] }) {
  return (
    <div className="divide-y border-y">
      {items.map((f) => (
        <details key={f.q} className="faq group">
          <summary className="flex cursor-pointer list-none items-start justify-between gap-4 py-4 text-left font-semibold text-ocean-deep marker:hidden hover:text-ocean [&::-webkit-details-marker]:hidden">
            <span className="text-[1.05rem] leading-snug">{f.q}</span>
            <Plus className="mt-0.5 size-5 shrink-0 text-ocean transition-transform duration-300 group-open:rotate-45" aria-hidden="true" />
          </summary>
          <p className="pb-5 font-bangla leading-relaxed text-foreground/80">{f.a}</p>
        </details>
      ))}
    </div>
  );
}
