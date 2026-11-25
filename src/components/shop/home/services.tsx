import { ServiceIcon } from "@/components/shop/service-icon";
import { services } from "@/config/site";

/** Services as an open list (no boxes): icon, Bangla name, short line. */
export function Services() {
  return (
    <section id="services" className="scroll-mt-28" aria-labelledby="services-heading">
      <div className="mx-auto max-w-7xl px-4 py-14 md:py-20">
        <div className="max-w-2xl">
          <h2 id="services-heading" className="font-display text-3xl font-bold text-ocean-deep md:text-4xl">
            এক ছাদের নিচে সম্পূর্ণ ওয়াটার সলিউশন
          </h2>
          <p className="mt-3 font-bangla text-lg text-muted-foreground">
            ডিজাইন ও নির্মাণ থেকে শুরু করে কেমিক্যাল সাপ্লাই ও রক্ষণাবেক্ষণ পর্যন্ত সব সেবা।
          </p>
        </div>
        <ul className="mt-10 grid grid-cols-1 gap-x-8 sm:grid-cols-2 lg:grid-cols-4">
          {services.map((s) => (
            <li key={s.title} className="flex gap-4 border-t py-5 sm:flex-col sm:gap-3 sm:py-6">
              <ServiceIcon name={s.icon} className="mt-1 size-7 shrink-0 text-ocean sm:mt-0" />
              <div>
                <h3 className="text-lg leading-snug font-semibold text-ocean-deep">{s.titleBn}</h3>
                <p className="mt-0.5 text-xs text-muted-foreground">{s.title}</p>
                <p className="mt-2 font-bangla text-[0.95rem] leading-relaxed text-foreground/80">{s.text}</p>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
