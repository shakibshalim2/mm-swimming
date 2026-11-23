import { Suspense } from "react";
import type { Metadata } from "next";
import { connection } from "next/server";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { ContactForm } from "@/components/shop/contact-form";
import { FacebookIcon, WhatsAppIcon } from "@/components/shop/icons";
import { PageHero } from "@/components/shop/page-hero";
import { services, site, whatsappLink } from "@/config/site";
import { getSettings } from "@/lib/catalog";

export const metadata: Metadata = {
  title: "Contact Us",
  description: `${site.name} এর সাথে যোগাযোগ করুন। সুইমিং পুল, ফোয়ারা, WTP/RO প্লান্ট ও ওয়াটারপ্রুফিং এর ফ্রি কোটেশন নিন।`,
  alternates: { canonical: "/contact" },
};

const card = "flex items-start gap-3 rounded-lg border bg-card p-4 transition-colors hover:border-ocean/40";
const iconWrap = "grid size-10 shrink-0 place-items-center rounded-full bg-secondary text-ocean";

async function SettingsContacts() {
  await connection();
  const s = await getSettings();
  const email = s.contactEmail || site.email;
  const facebook = s.facebookUrl || site.facebookUrl;
  return (
    <>
      {email && (
        <a href={`mailto:${email}`} className={card}>
          <span className={iconWrap}><Mail className="size-5" /></span>
          <span className="min-w-0">
            <span className="block text-xs font-semibold text-muted-foreground">Email</span>
            <span className="block font-bold break-all text-ocean-deep">{email}</span>
          </span>
        </a>
      )}
      {facebook && (
        <a href={facebook} target="_blank" rel="noopener noreferrer" className={card}>
          <span className={iconWrap}><FacebookIcon className="size-5" /></span>
          <span>
            <span className="block text-xs font-semibold text-muted-foreground">Facebook</span>
            <span className="block font-bold text-ocean-deep">মেসেজ দিন</span>
          </span>
        </a>
      )}
      <div className={card}>
        <span className={iconWrap}><MapPin className="size-5" /></span>
        <span>
          <span className="block text-xs font-semibold text-muted-foreground">Address</span>
          <span className="block font-bangla font-bold text-ocean-deep">{s.officeAddress || site.address}</span>
        </span>
      </div>
    </>
  );
}

export default function ContactPage() {
  return (
    <>
      <PageHero
        crumb="Contact"
        title="যোগাযোগ করুন"
        subtitle="প্রজেক্টের জন্য ফ্রি পরামর্শ ও কোটেশন নিন। ফর্ম পূরণ করলে আমাদের টিম দ্রুত আপনার সাথে যোগাযোগ করবে।"
      />
      <div className="mx-auto grid max-w-7xl gap-8 px-4 py-12 md:py-16 lg:grid-cols-[1fr_1.3fr]">
        <div className="space-y-3">
          <a href={site.phoneHref} className={card}>
            <span className={iconWrap}><Phone className="size-5" /></span>
            <span>
              <span className="block text-xs font-semibold text-muted-foreground">Hot Line</span>
              <span className="block text-lg font-extrabold text-ocean-deep">{site.phone}</span>
            </span>
          </a>
          <a href={whatsappLink("আসসালামু আলাইকুম, আমি একটি প্রজেক্ট নিয়ে কথা বলতে চাই।")} target="_blank" rel="noopener noreferrer" className={card}>
            <span className="grid size-10 shrink-0 place-items-center rounded-full bg-whatsapp/10 text-whatsapp"><WhatsAppIcon className="size-5" /></span>
            <span>
              <span className="block text-xs font-semibold text-muted-foreground">WhatsApp</span>
              <span className="block text-lg font-extrabold text-ocean-deep">{site.phone}</span>
            </span>
          </a>
          <Suspense fallback={null}>
            <SettingsContacts />
          </Suspense>
          <div className={card}>
            <span className={iconWrap}><Clock className="size-5" /></span>
            <span className="font-bangla">
              <span className="block text-xs font-semibold text-muted-foreground">সময়</span>
              <span className="block font-bold text-ocean-deep">শনি – বৃহস্পতি, সকাল ১০টা – সন্ধ্যা ৭টা</span>
              <span className="block text-xs text-muted-foreground">WhatsApp-এ যেকোনো সময় মেসেজ দিতে পারেন</span>
            </span>
          </div>
        </div>
        <ContactForm services={services.map((s) => ({ value: s.title, label: `${s.titleBn} (${s.title})` }))} />
      </div>
    </>
  );
}
