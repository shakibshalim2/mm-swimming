import type { Metadata } from "next";
import Link from "next/link";
import { LegalBody, PageHero } from "@/components/shop/page-hero";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Terms & Conditions",
  description: `${site.name} ওয়েবসাইট ব্যবহার ও অর্ডারের শর্তাবলী।`,
  alternates: { canonical: "/terms" },
};

export default function TermsPage() {
  return (
    <>
      <PageHero crumb="Terms" title="শর্তাবলী" />
      <LegalBody updated="২৩ নভেম্বর ২০২৬">
        <section>
          <p>এই ওয়েবসাইট ব্যবহার করে বা অর্ডার দিয়ে আপনি নিচের শর্তগুলোতে সম্মত হচ্ছেন।</p>
        </section>

        <section>
          <h2>অর্ডার ও কনফার্মেশন</h2>
          <ul>
            <li>অর্ডার দেওয়ার পর আমাদের প্রতিনিধি ফোন করে অর্ডার কনফার্ম করবেন। কনফার্ম না হওয়া পর্যন্ত অর্ডার পাঠানো হয় না।</li>
            <li>ভুল বা অসম্পূর্ণ তথ্য, অথবা স্টক না থাকলে আমরা অর্ডার বাতিল করার অধিকার রাখি। সেক্ষেত্রে আপনাকে জানানো হবে।</li>
          </ul>
        </section>

        <section>
          <h2>দাম ও পেমেন্ট</h2>
          <ul>
            <li>সব দাম বাংলাদেশি টাকায় (৳)। দাম ও স্টক পূর্ব ঘোষণা ছাড়াই পরিবর্তন হতে পারে। অর্ডারের সময়ের দামই প্রযোজ্য।</li>
            <li>পেমেন্ট: ক্যাশ অন ডেলিভারি। প্রোডাক্ট হাতে পেয়ে ডেলিভারি ম্যানকে টাকা দিন।</li>
          </ul>
        </section>

        <section>
          <h2>ডেলিভারি</h2>
          <ul>
            <li>ঢাকার ভেতরে সাধারণত ১–৩ কর্মদিবস, ঢাকার বাইরে ২–৫ কর্মদিবস লাগে। কুরিয়ার, আবহাওয়া বা ছুটির কারণে দেরি হতে পারে।</li>
            <li>ডেলিভারি চার্জ চেকআউটে দেখানো হয় এবং এলাকা অনুযায়ী আলাদা।</li>
            <li>কারণ ছাড়া প্রোডাক্ট গ্রহণ না করলে ভবিষ্যতে ক্যাশ অন ডেলিভারি সুবিধা বন্ধ করা হতে পারে।</li>
          </ul>
        </section>

        <section>
          <h2>প্রোডাক্টের তথ্য</h2>
          <p>
            প্রোডাক্টের ছবি ও বিবরণ যতটা সম্ভব সঠিক রাখা হয়। তবে স্ক্রিন বা আলোর কারণে রঙে সামান্য পার্থক্য হতে পারে।
            কেমিক্যাল ও যন্ত্রপাতি প্যাকেটের নির্দেশনা অনুযায়ী ব্যবহার করুন।
          </p>
        </section>

        <section>
          <h2>প্রজেক্ট ও সার্ভিস</h2>
          <p>
            পুল নির্মাণ, ফোয়ারা, WTP/RO প্লান্ট, ওয়াটারপ্রুফিং ও ল্যান্ডস্কেপের কাজের খরচ, সময়সীমা, অগ্রিম পেমেন্ট ও ওয়ারেন্টি সাইট ভিজিটের পর লিখিত কোটেশন/চুক্তিতে নির্ধারিত হবে।
          </p>
        </section>

        <section>
          <h2>রিটার্ন ও রিফান্ড</h2>
          <p>
            বিস্তারিত দেখুন আমাদের <Link href="/return-policy" className="font-semibold text-ocean hover:underline">রিটার্ন ও রিফান্ড নীতি</Link> পেজে।
          </p>
        </section>

        <section>
          <h2>যোগাযোগ</h2>
          <p>
            যেকোনো প্রশ্নে কল/WhatsApp করুন <a href={site.phoneHref} className="font-semibold text-ocean hover:underline">{site.phone}</a>।
          </p>
        </section>
      </LegalBody>
    </>
  );
}
