import type { AdminGuide } from "./types";

export const moneyGuides: Record<string, AdminGuide> = {
  "/admin/ai-report": {
    what: {
      en: "The day's sales, profit, orders and ad spend in one place, with what needs attention now.",
      bn: "প্রতিদিনের বিক্রি, লাভ, অর্ডার আর বিজ্ঞাপন খরচ এক জায়গায়, সাথে কোন কাজে এখনই নজর দরকার।",
    },
    steps: {
      en: [
        "Pick a day at the top to see its numbers; they match Profit & Loss.",
        "With a DeepSeek key in Integrations the AI writes advice. Without a key you still get the plain report.",
        "Press the refresh button for a fresh AI report.",
      ],
      bn: [
        "উপরে থেকে দিন বাছুন। হিসাব লাভ-ক্ষতি পাতার সাথে একই।",
        "Integrations-এ DeepSeek key থাকলে AI পরামর্শ লেখে। key না থাকলেও সাধারণ রিপোর্ট দেখাবে।",
        "নতুন AI রিপোর্ট চাইলে নতুন করে বানান বোতাম চাপুন।",
      ],
    },
  },
  "/admin/profit": {
    what: {
      en: "How much money came in, what it cost and the real profit. Profit only counts Delivered orders.",
      bn: "কত টাকা এলো, খরচ কত গেল আর শেষে আসল লাভ কত। লাভ ধরা হয় শুধু Delivered অর্ডার থেকে।",
    },
    steps: {
      en: [
        "Enter each product's buying price (Products → edit). Without it the cost is taken as zero and profit looks too high.",
        "Ad costs come from Ad Spends.",
        "Set the COD and gateway fee percentages once: what Steadfast and bKash keep.",
      ],
      bn: [
        "প্রতিটি প্রোডাক্টের কেনা দাম বসান (Products → Edit)। না বসালে খরচ শূন্য ধরা হয়, তখন লাভ বেশি দেখায়।",
        "বিজ্ঞাপনের খরচ আসে বিজ্ঞাপন খরচ পাতা থেকে।",
        "COD ফি ও Gateway ফি-এর হার একবার বসালেই হবে: Steadfast ও bKash যত % কাটে।",
      ],
    },
  },
  "/admin/ads": {
    what: { en: "What Facebook and Instagram ads cost and what they brought in.", bn: "Facebook ও Instagram-এর বিজ্ঞাপনে কত খরচ হলো আর কী ফল এলো।" },
    steps: {
      en: [
        "Add the Meta access token and ad account ID here once.",
        "Pick a period; with a dollar rate set, spend is shown in taka.",
        "Cost per result means how much one purchase or message cost.",
      ],
      bn: [
        "প্রথমবার এখানে Meta access token ও ad account ID বসান।",
        "সময় বাছুন। ডলার রেট বসালে খরচ টাকায় দেখায়।",
        "খরচ/ফল মানে একটি Purchase বা Message পেতে কত খরচ হলো।",
      ],
    },
  },
  "/admin/ad-spends": {
    what: { en: "Daily advertising costs. Profit & Loss takes ad costs from here.", bn: "প্রতিদিনের বিজ্ঞাপন খরচের তালিকা। লাভ-ক্ষতির হিসাব এখান থেকেই খরচ নেয়।" },
    steps: {
      en: [
        "Sync from Meta fills in the last days' spend in taka. Syncing again does not make duplicates.",
        "Add spend on Google or anywhere else by hand.",
      ],
      bn: [
        "Sync from Meta চাপলে গত কয়েক দিনের খরচ টাকায় চলে আসে। আবার চাপলে নকল হয় না।",
        "Google বা অন্য কোথাও খরচ হলে নিজে লিখে যোগ করুন।",
      ],
    },
  },
  "/admin/steadfast-payments": {
    what: { en: "Payments Steadfast has sent you for delivered parcels.", bn: "ডেলিভারি হওয়া পার্সেলের যে টাকা Steadfast আপনাকে পাঠিয়েছে তার তালিকা।" },
    steps: {
      en: [
        "The list comes straight from Steadfast; a Steadfast key is needed (Integrations).",
        "Open a payment to see which parcels it covers and the charges taken.",
      ],
      bn: [
        "তালিকা সরাসরি Steadfast থেকে আসে, তাই Integrations-এ Steadfast key লাগবে।",
        "কোনো পেমেন্ট খুললে কোন কোন পার্সেলের টাকা আর কত চার্জ কাটা হয়েছে তা দেখা যায়।",
      ],
    },
  },
};
