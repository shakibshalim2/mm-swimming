import type { Metadata } from "next";
import Link from "next/link";
import { LegalBody, PageHero } from "@/components/shop/page-hero";
import { site } from "@/config/site";

export const metadata: Metadata = {
  title: "Return & Refund Policy",
  description: `${site.name} এর রিটার্ন, এক্সচেঞ্জ ও রিফান্ড নীতি।`,
  alternates: { canonical: "/return-policy" },
};

export default function ReturnPolicyPage() {
  return (
    <>
      <PageHero crumb="Return Policy" title="রিটার্ন ও রিফান্ড নীতি" />
      <LegalBody updated="২৩ নভেম্বর ২০২৬">
        <section>
          <h2>ডেলিভারির সময় প্রোডাক্ট দেখে নিন</h2>
          <ul>
            <li>ডেলিভারি ম্যানের সামনেই প্যাকেট খুলে প্রোডাক্ট, সাইজ/মডেল ও পরিমাণ মিলিয়ে নিন।</li>
            <li>প্রোডাক্ট ভাঙা, ভুল বা অসম্পূর্ণ হলে তখনই ডেলিভারি ম্যানের কাছে ফেরত দিন এবং আমাদের কল করুন। সেক্ষেত্রে প্রোডাক্টের দাম দিতে হবে না।</li>
          </ul>
        </section>

        <section>
          <h2>কখন রিটার্ন বা এক্সচেঞ্জ করা যাবে</h2>
          <ul>
            <li>ভুল প্রোডাক্ট বা ভিন্ন সাইজ/মডেল পাঠানো হলে।</li>
            <li>ডেলিভারির সময় প্রোডাক্ট ক্ষতিগ্রস্ত থাকলে।</li>
            <li>ব্যবহারের আগেই উৎপাদনগত ত্রুটি (manufacturing defect) পাওয়া গেলে।</li>
          </ul>
          <p className="mt-3">
            প্রোডাক্ট হাতে পাওয়ার <strong>৩ দিনের মধ্যে</strong> অর্ডার নম্বর এবং সমস্যার ছবি/ভিডিওসহ আমাদের WhatsApp বা ফোনে জানাতে হবে।
            প্রোডাক্ট অব্যবহৃত, মূল প্যাকেট ও সব এক্সেসরিজসহ থাকতে হবে।
          </p>
        </section>

        <section>
          <h2>যেগুলো রিটার্নযোগ্য নয়</h2>
          <ul>
            <li>প্যাকেট খোলা বা ব্যবহৃত পুল কেমিক্যাল (ক্লোরিন, অ্যালজিসাইড ইত্যাদি), যা নিরাপত্তার কারণে ফেরত নেওয়া যায় না।</li>
            <li>ক্রেতার ভুল ব্যবহার, ভুল ইনস্টলেশন বা অসাবধানতায় নষ্ট হওয়া প্রোডাক্ট।</li>
            <li>অর্ডার অনুযায়ী বিশেষভাবে তৈরি বা কাটা প্রোডাক্ট (যেমন নির্দিষ্ট মাপের পাইপ বা কভার)।</li>
            <li>মন পরিবর্তনের কারণে রিটার্ন (প্রোডাক্টে সমস্যা না থাকলে)।</li>
          </ul>
        </section>

        <section>
          <h2>রিফান্ড</h2>
          <ul>
            <li>ফেরত আসা প্রোডাক্ট আমাদের কাছে পৌঁছে যাচাই হওয়ার পর <strong>৭ কর্মদিবসের মধ্যে</strong> bKash, Nagad বা ব্যাংকের মাধ্যমে রিফান্ড দেওয়া হবে।</li>
            <li>আমাদের ভুলের কারণে রিটার্ন হলে ডেলিভারি চার্জসহ পুরো টাকা ফেরত দেওয়া হবে।</li>
            <li>অন্য কারণে রিটার্ন হলে ডেলিভারি ও রিটার্ন চার্জ কেটে রাখা হতে পারে।</li>
          </ul>
        </section>

        <section>
          <h2>সার্ভিস ও প্রজেক্টের কাজ</h2>
          <p>
            সুইমিং পুল নির্মাণ, ফোয়ারা, WTP/RO প্লান্ট, ওয়াটারপ্রুফিং ইত্যাদি প্রজেক্টের ওয়ারেন্টি, পেমেন্ট ও রিফান্ডের শর্ত প্রতিটি প্রজেক্টের লিখিত কোটেশন/চুক্তিতে আলাদাভাবে উল্লেখ থাকবে।
          </p>
        </section>

        <section>
          <h2>যোগাযোগ</h2>
          <p>
            রিটার্ন বা রিফান্ডের জন্য কল/WhatsApp করুন <a href={site.phoneHref} className="font-semibold text-ocean hover:underline">{site.phone}</a> অথবা{" "}
            <Link href="/contact" className="font-semibold text-ocean hover:underline">Contact পেজ</Link> থেকে মেসেজ দিন।
          </p>
        </section>
      </LegalBody>
    </>
  );
}
