import { WhatsAppIcon } from "@/components/shop/icons";
import { whatsappLink } from "@/config/site";
import { PoolCalculator } from "./pool-calculator";

/** Pool water & chlorine calculator section. */
export function PoolCare() {
  return (
    <section id="pool-calculator" className="bg-shallow scroll-mt-28" aria-labelledby="calc-heading">
      <div className="mx-auto grid max-w-7xl items-center gap-10 px-4 py-14 md:py-20 lg:grid-cols-[1fr_1.25fr] lg:gap-16">
        <div>
          <h2 id="calc-heading" className="font-display text-3xl font-bold text-ocean-deep md:text-4xl">
            আপনার পুলে কত পানি, কতটা ক্লোরিন?
          </h2>
          <p className="mt-4 max-w-md font-bangla text-lg leading-relaxed text-foreground/80">
            পুলের দৈর্ঘ্য, প্রস্থ আর গড় গভীরতা দিন। পানির পরিমাণ আর ক্লোরিনের আনুমানিক মাত্রা সাথে সাথে দেখাবে।
          </p>
          <ul className="mt-5 space-y-2 font-bangla text-foreground/80">
            <li>ভালো পানির জন্য pH ৭.২–৭.৬ আর ফ্রি ক্লোরিন ১–৩ ppm রাখুন।</li>
            <li>পানি সবুজ বা ঘোলা হলে শক ট্রিটমেন্ট দিন।</li>
          </ul>
          <a
            href={whatsappLink("আসসালামু আলাইকুম, আমি পুলের ক্লোরিন/কেমিক্যাল অর্ডার করতে চাই।")}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-7 inline-flex h-12 items-center gap-2 rounded-lg bg-whatsapp px-5 font-bold text-white hover:bg-whatsapp/90"
          >
            <WhatsAppIcon className="size-5" /> ক্লোরিন ও কেমিক্যাল অর্ডার করুন
          </a>
        </div>
        <PoolCalculator />
      </div>
    </section>
  );
}
