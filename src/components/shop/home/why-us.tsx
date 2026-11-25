import { Cpu, Headset, ShieldCheck, Users } from "lucide-react";
import { highlights } from "@/config/site";

const icons = [Cpu, Users, ShieldCheck, Headset];

/** Four reasons, on the shallow-water tint. */
export function WhyUs() {
  return (
    <section className="bg-shallow" aria-labelledby="why-heading">
      <div className="mx-auto grid max-w-7xl gap-10 px-4 py-14 md:py-20 lg:grid-cols-[1fr_2fr] lg:gap-16">
        <div>
          <h2 id="why-heading" className="font-display text-3xl font-bold text-ocean-deep md:text-4xl">
            কেন আমাদের বেছে নেবেন?
          </h2>
          <p className="mt-3 max-w-sm font-bangla text-lg text-foreground/75">
            পুল তৈরি থেকে বছরের পর বছর রক্ষণাবেক্ষণ, প্রতিটি ধাপে আমাদের ইঞ্জিনিয়াররা পাশে থাকেন।
          </p>
        </div>
        <ul className="grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {highlights.map((h, i) => {
            const Icon = icons[i];
            return (
              <li key={h.title} className="flex gap-4">
                <span className="grid size-11 shrink-0 place-items-center rounded-full bg-white text-ocean shadow-[0_0_0_1px_var(--border)]">
                  <Icon className="size-5" />
                </span>
                <div>
                  <h3 className="text-lg font-semibold text-ocean-deep">{h.title}</h3>
                  <p className="mt-1 font-bangla text-foreground/75">{h.text}</p>
                </div>
              </li>
            );
          })}
        </ul>
      </div>
    </section>
  );
}
