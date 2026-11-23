import type { Metadata } from "next";
import Link from "next/link";
import { LegalBody, PageHero } from "@/components/shop/page-hero";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: `${site.name} কীভাবে আপনার তথ্য সংগ্রহ, ব্যবহার ও সুরক্ষিত রাখে।`,
  alternates: { canonical: "/privacy-policy" },
};

export default function PrivacyPolicyPage() {
  return (
    <>
      <PageHero crumb="Privacy Policy" title="প্রাইভেসি পলিসি" />
      <LegalBody updated="২৩ নভেম্বর ২০২৬">
        <section>
          <p>
            {site.name} (&ldquo;আমরা&rdquo;) আপনার ব্যক্তিগত তথ্যের গোপনীয়তাকে গুরুত্ব দেয়। এই পেজে বলা আছে আমাদের ওয়েবসাইট ব্যবহার করলে আমরা কী তথ্য নিই,
            কেন নিই এবং কীভাবে সুরক্ষিত রাখি।
          </p>
        </section>

        <section>
          <h2>আমরা কী তথ্য সংগ্রহ করি</h2>
          <ul>
            <li>অর্ডার করার সময়: নাম, মোবাইল নম্বর, ইমেইল (ঐচ্ছিক), ডেলিভারি ঠিকানা ও অর্ডার নোট।</li>
            <li>যোগাযোগ/কোটেশন ফর্মে: নাম, মোবাইল নম্বর, ইমেইল, প্রজেক্টের লোকেশন ও আপনার মেসেজ।</li>
            <li>ওয়েবসাইট ব্যবহারের তথ্য: কোন পেজ দেখেছেন, ডিভাইস ও ব্রাউজারের ধরন (কুকির মাধ্যমে)।</li>
          </ul>
          <p className="mt-3">আমরা কোনো কার্ড বা ব্যাংক তথ্য সংগ্রহ করি না। সব অর্ডার ক্যাশ অন ডেলিভারি।</p>
        </section>

        <section>
          <h2>তথ্য কেন ব্যবহার করি</h2>
          <ul>
            <li>অর্ডার কনফার্ম, প্যাকিং ও ডেলিভারি করতে।</li>
            <li>অর্ডার বা প্রজেক্ট নিয়ে আপনার সাথে ফোন/WhatsApp-এ যোগাযোগ করতে।</li>
            <li>ওয়েবসাইট ও সেবার মান উন্নত করতে।</li>
          </ul>
        </section>

        <section>
          <h2>কার সাথে তথ্য শেয়ার করা হয়</h2>
          <ul>
            <li>
              <strong>কুরিয়ার সার্ভিস</strong> (যেমন Steadfast): শুধু ডেলিভারির জন্য প্রয়োজনীয় নাম, ফোন, ঠিকানা ও ক্যাশ অন ডেলিভারির টাকার পরিমাণ।
            </li>
            <li>
              <strong>Meta (Facebook) Pixel ও Google Tag Manager</strong>: বিজ্ঞাপনের ফলাফল মাপার জন্য পেজ দেখা ও অর্ডারের মতো ইভেন্ট (নাম/ফোন পাঠানো হয় না)।
            </li>
          </ul>
          <p className="mt-3">আমরা আপনার তথ্য কখনো বিক্রি করি না।</p>
        </section>

        <section>
          <h2>কুকি</h2>
          <p>
            কার্টে রাখা প্রোডাক্ট মনে রাখতে ব্রাউজারে তথ্য সংরক্ষণ করা হয়। বিজ্ঞাপন ও পরিসংখ্যানের জন্য Meta ও Google কুকি ব্যবহার করতে পারে।
            ব্রাউজারের সেটিংস থেকে আপনি কুকি বন্ধ বা মুছে ফেলতে পারেন।
          </p>
        </section>

        <section>
          <h2>তথ্যের সুরক্ষা</h2>
          <p>
            আপনার তথ্য আমাদের নিজস্ব সার্ভারে সংরক্ষিত থাকে এবং শুধু অনুমোদিত কর্মীরা পাসওয়ার্ড-সুরক্ষিত অ্যাডমিন প্যানেল থেকে দেখতে পারেন।
            ওয়েবসাইটের সব যোগাযোগ এনক্রিপ্টেড (HTTPS)।
          </p>
        </section>

        <section>
          <h2>আপনার অধিকার</h2>
          <p>
            আপনার কোন তথ্য আমাদের কাছে আছে তা জানতে, সংশোধন করতে বা মুছে ফেলতে চাইলে কল/WhatsApp করুন{" "}
            <a href={site.phoneHref} className="font-semibold text-ocean hover:underline">{site.phone}</a> অথবা{" "}
            <Link href="/contact" className="font-semibold text-ocean hover:underline">Contact পেজ</Link> ব্যবহার করুন।
          </p>
        </section>
      </LegalBody>
    </>
  );
}
