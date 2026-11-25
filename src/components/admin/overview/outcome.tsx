import Link from "next/link";
import { BookOpenText } from "lucide-react";
import type { Overview } from "@/lib/overview/data";
import { Card } from "../ui";
import { bn, GROUP_META, pct } from "./meta";

const PARTS = ["delivered", "running", "cancelled", "returned"] as const;

/** Donut: where this period's orders ended up. */
export function OutcomeDonut({ o, label }: { o: Overview; label: string }) {
  const total = o.tally.total.count;
  let at = 0;
  const stops = PARTS.map((k) => {
    const share = total ? (o.tally[k].count / total) * 100 : 0;
    const seg = `${GROUP_META[k].color} ${at}% ${at + share}%`;
    at += share;
    return seg;
  });
  const bg = total ? `conic-gradient(${stops.join(", ")})` : "conic-gradient(var(--muted) 0 100%)";

  return (
    <Card className="p-4 md:p-5">
      <div className="mb-4 flex items-baseline justify-between gap-3">
        <h2 className="text-lg font-bold text-ocean-deep">অর্ডারের ফলাফল</h2>
        <p className="text-sm text-muted-foreground">{label}</p>
      </div>
      <div className="flex flex-col items-center gap-6 sm:flex-row lg:flex-col 2xl:flex-row">
        <div className="relative grid size-44 shrink-0 place-items-center rounded-full" style={{ background: bg }} role="img" aria-label={`মোট ${total} অর্ডার`}>
          <div className="grid size-28 place-items-center rounded-full bg-white text-center">
            <div>
              <p className="font-display text-3xl font-bold text-ocean-deep">{bn(total)}</p>
              <p className="text-xs text-muted-foreground">মোট অর্ডার</p>
            </div>
          </div>
        </div>
        <ul className="w-full space-y-2.5">
          {PARTS.map((k) => (
            <li key={k} className="flex items-center gap-3 text-sm">
              <span className="size-3 rounded-sm" style={{ background: GROUP_META[k].color }} aria-hidden="true" />
              <span className="flex-1 font-semibold">{GROUP_META[k].label}</span>
              <span className="text-muted-foreground">{pct(total ? (o.tally[k].count / total) * 100 : 0)}</span>
              <span className="w-10 text-right font-bold">{bn(o.tally[k].count)}</span>
            </li>
          ))}
        </ul>
      </div>
      <div className="mt-5 space-y-3 border-t pt-4">
        {[
          ["ডেলিভারি সফলতা", o.rates.success, "#059669"],
          ["বাতিলের হার", o.rates.cancel, "#e11d48"],
        ].map(([l, v, c]) => (
          <div key={l as string} className="grid grid-cols-[7.5rem_1fr_3.5rem] items-center gap-3 text-sm">
            <span className="font-semibold">{l}</span>
            <span className="h-2 overflow-hidden rounded-full bg-muted">
              <span className="block h-full rounded-full" style={{ width: `${v}%`, background: c as string }} />
            </span>
            <span className="text-right font-bold" style={{ color: c as string }}>
              {pct(v as number)}
            </span>
          </div>
        ))}
      </div>
    </Card>
  );
}

/** Plain-Bangla guide: what each part means and what to do about it. */
export function Guide() {
  const rows: [string, string][] = [
    ["উপরের সময় বাটন", "আজ, গতকাল, ৭ দিন, ৩০ দিন, এই মাস বা Custom তারিখ বাছুন। নিচের সব হিসাব সেই সময়ের।"],
    ["মোট অর্ডার", "ওই সময়ে যত অর্ডার এসেছে (অর্ডারের তারিখ ধরে)। ডিলিট করা অর্ডার এতে নেই।"],
    ["চলমান", "Pending, Confirmed, Processing বা Shipped। এগুলো এখনো শেষ হয়নি: Orders পেজে গিয়ে কল করে কনফার্ম করুন ও কুরিয়ারে পাঠান।"],
    ["ডেলিভারি সফলতা", "শেষ হওয়া অর্ডারের (ডেলিভারি + বাতিল + ফেরত) মধ্যে কত % কাস্টমার পেয়েছেন। যত বেশি, তত ভালো।"],
    ["বাতিল / ফেরত বেশি হলে", "পাঠানোর আগে কাস্টমারকে ফোন করে নিশ্চিত হোন, ঠিকানা ও ফোন নম্বর মিলিয়ে নিন।"],
    ["ডিলিট করা", "ডিলিট করার তারিখ ধরে গোনা হয়, কে কখন ডিলিট করেছে নিচের তালিকায় আছে।"],
    ["প্রোডাক্ট টেবিল", "কোন প্রোডাক্ট বেশি চলছে দেখে স্টক ঠিক রাখুন। ফেরত বেশি হলে প্রোডাক্টের বিবরণ বা ছবি যাচাই করুন।"],
  ];
  return (
    <details className="group rounded-2xl bg-white ring-1 ring-border/70" open>
      <summary className="flex cursor-pointer list-none items-center gap-2 px-4 py-3.5 font-bold text-ocean-deep md:px-5 [&::-webkit-details-marker]:hidden">
        <BookOpenText className="size-5 text-ocean" /> এই পেজ কীভাবে পড়বেন
        <span className="ml-auto text-sm font-semibold text-ocean group-open:hidden">দেখুন</span>
        <span className="ml-auto hidden text-sm font-semibold text-ocean group-open:inline">লুকান</span>
      </summary>
      <dl className="grid gap-x-8 gap-y-3 border-t px-4 py-4 md:grid-cols-2 md:px-5">
        {rows.map(([t, d]) => (
          <div key={t}>
            <dt className="font-semibold">{t}</dt>
            <dd className="font-bangla text-sm leading-relaxed text-muted-foreground">{d}</dd>
          </div>
        ))}
      </dl>
      <p className="border-t px-4 py-3 text-sm md:px-5">
        অর্ডার নিয়ে কাজ করতে{" "}
        <Link href="/admin/orders" className="font-semibold text-ocean hover:underline">
          Orders পেজে যান
        </Link>
        ।
      </p>
    </details>
  );
}
