import type { AdminGuide } from "./types";

export const salesGuides: Record<string, AdminGuide> = {
  "/admin": {
    what: { en: "What needs doing today, at a glance.", bn: "আজ কোন কাজগুলো বাকি আছে, তা এখানে এক নজরে দেখা যায়।" },
    steps: {
      en: [
        "The buttons in the blue box open the most used jobs: new order, add product, overview and inquiries.",
        "The four cards show today's orders, the last 30 days' sales, orders waiting for the courier and live products.",
        "Click a status in 'Orders by status' to see only those orders.",
        "Click a recent order to open it.",
      ],
      bn: [
        "নীল বক্সের বোতামগুলো দিয়ে সবচেয়ে বেশি দরকারি কাজ খোলে: নতুন অর্ডার, প্রোডাক্ট যোগ, ওভারভিউ ও ইনকোয়ারি।",
        "চারটি কার্ডে আজকের অর্ডার, গত ৩০ দিনের বিক্রি, কুরিয়ারে পাঠানো বাকি অর্ডার আর চালু প্রোডাক্টের সংখ্যা দেখায়।",
        "স্ট্যাটাস অনুযায়ী অর্ডার অংশে কোনো স্ট্যাটাসে চাপ দিলে শুধু সেই অর্ডারগুলো দেখাবে।",
        "সাম্প্রতিক অর্ডারের কোনো সারিতে চাপ দিলে সেই অর্ডার খুলবে।",
      ],
    },
  },
  "/admin/overview": {
    what: {
      en: "How many orders came, how many were delivered or cancelled, how much money came in and which products sell best.",
      bn: "কতগুলো অর্ডার এসেছে, কতগুলো Delivered বা Cancelled হয়েছে, কত টাকা এসেছে এবং কোন প্রোডাক্ট বেশি চলছে, তা এখানে দেখা যায়।",
    },
    steps: {
      en: [
        "Pick a period at the top: today, yesterday, 7 or 30 days, this month or your own dates. Everything below follows it.",
        "Orders are counted by the day they were placed, in Bangladesh time. Deleted orders are not in the total.",
        "In progress means Pending, Confirmed, Processing or Shipped: call, confirm and send these from Orders.",
        "Delivery success is the share of finished orders (delivered + cancelled + returned) that reached the customer. Higher is better.",
        "Many cancels or returns? Call the customer before sending and check the address and phone number.",
        "Deleted orders are counted by the day they were deleted; the list shows who deleted them.",
        "Watch the product table to keep stock right; if one product comes back often, check its photos and description.",
      ],
      bn: [
        "উপরে থেকে সময় বাছুন: আজ, গতকাল, ৭ বা ৩০ দিন, এই মাস বা নিজের তারিখ। নিচের সব হিসাব সেই সময়ের।",
        "অর্ডার যেদিন এসেছে সেই তারিখ ধরে গোনা হয়, বাংলাদেশের সময় অনুযায়ী। ডিলিট করা অর্ডার মোটের মধ্যে নেই।",
        "চলমান মানে Pending, Confirmed, Processing বা Shipped: Orders পেজে গিয়ে কল করে কনফার্ম করুন ও কুরিয়ারে পাঠান।",
        "ডেলিভারি সফলতা মানে শেষ হওয়া অর্ডারের (ডেলিভারি + বাতিল + ফেরত) মধ্যে কত % কাস্টমার পেয়েছেন। যত বেশি, তত ভালো।",
        "বাতিল বা ফেরত বেশি হলে পাঠানোর আগে কাস্টমারকে ফোন করে নিশ্চিত হোন, ঠিকানা ও ফোন নম্বর মিলিয়ে নিন।",
        "ডিলিট করা অর্ডার ডিলিটের তারিখ ধরে গোনা হয়, কে কখন ডিলিট করেছে নিচের তালিকায় আছে।",
        "প্রোডাক্ট টেবিল দেখে স্টক ঠিক রাখুন। কোনো প্রোডাক্ট বেশি ফেরত এলে তার ছবি ও বিবরণ যাচাই করুন।",
      ],
    },
  },
  "/admin/orders": {
    what: { en: "Customer orders, payment and courier work happen here.", bn: "কাস্টমারের অর্ডার, পেমেন্ট ও কুরিয়ারের কাজ এখান থেকে হয়।" },
    steps: {
      en: [
        "First call the customer and set the order to Confirmed. At every step the customer gets an SMS by themselves (if SMS is connected).",
        "Send to Steadfast books the parcel and the order becomes Shipped. Tick several orders to change status or send them all at once.",
        "Open an order (eye icon) for everything: payment (unpaid / advance / paid), the customer's earlier orders, the timeline, messages sent, and returns.",
        "Sent with another courier? Fill in the courier and consignment ID in the order, save, then set it to Shipped.",
        "New orders and courier updates appear every 20 seconds by themselves.",
        "Placing an order takes its stock; cancelling gives it back. A cancelled order cannot be reopened.",
        "Only Pending or Cancelled orders that are not with the courier and have no payment can be deleted.",
      ],
      bn: [
        "প্রথমে কাস্টমারকে ফোন করে অর্ডার Confirmed করুন। প্রতিটি ধাপে কাস্টমার নিজে থেকে SMS পান (SMS যুক্ত থাকলে)।",
        "Send to Steadfast চাপলে পার্সেল বুক হয় আর অর্ডার Shipped হয়। কয়েকটি অর্ডারে টিক দিয়ে একসাথে স্ট্যাটাস বদলানো বা কুরিয়ারে পাঠানো যায়।",
        "চোখের আইকন চাপলে অর্ডারের সব খুলবে: পেমেন্ট (বাকি / অগ্রিম / পরিশোধ), কাস্টমারের আগের অর্ডার, ধাপের ইতিহাস, পাঠানো মেসেজ আর ফেরত।",
        "অন্য কুরিয়ারে পাঠালে অর্ডারের ভেতরে কুরিয়ার ও Consignment ID লিখে Save করুন, তারপর Shipped দিন।",
        "নতুন অর্ডার ও কুরিয়ারের খবর প্রতি ২০ সেকেন্ডে নিজে থেকে আসে।",
        "অর্ডার হলে স্টক কমে যায়, বাতিল করলে ফেরত আসে। একবার বাতিল করলে অর্ডার আর চালু করা যায় না।",
        "শুধু Pending বা Cancelled, কুরিয়ারে না যাওয়া ও টাকা জমা না হওয়া অর্ডার মোছা যায়।",
      ],
    },
  },
  "/admin/orders/new": {
    what: { en: "Add an order that came by phone, WhatsApp or Facebook.", bn: "ফোন, WhatsApp বা Facebook-এ পাওয়া অর্ডার এখান থেকে যোগ করুন।" },
    steps: {
      en: [
        "Enter the customer's name, phone and address, then add the products.",
        "Delivery charge follows the district, but you can change it.",
        "Pick where the order came from so the overview shows which channel sells.",
      ],
      bn: [
        "কাস্টমারের নাম, ফোন ও ঠিকানা লিখে প্রোডাক্ট যোগ করুন।",
        "ডেলিভারি চার্জ জেলা দেখে নিজে বসে যায়, দরকার হলে বদলাতে পারবেন।",
        "অর্ডার কোথা থেকে এসেছে তা বেছে নিন, তাহলে ওভারভিউতে বোঝা যাবে কোন মাধ্যমে বেশি বিক্রি হচ্ছে।",
      ],
    },
  },
  "/admin/checkouts": {
    what: { en: "People who typed a phone number at checkout but did not finish the order.", bn: "যারা চেকআউটে মোবাইল নম্বর দিয়েছেন কিন্তু অর্ডার শেষ করেননি।" },
    steps: {
      en: [
        "Call or WhatsApp them to help finish the order (the WhatsApp text is ready).",
        "After talking, press “Talked”; if it isn't needed, press “Not needed”.",
        "When the same number orders, it moves to “Became orders” by itself.",
      ],
      bn: [
        "ফোন বা WhatsApp করে অর্ডারে সাহায্য করুন (WhatsApp-এর লেখা তৈরি থাকে)।",
        "কথা হলে “কথা হয়েছে” চাপুন, দরকার না হলে “দরকার নেই”।",
        "একই নম্বর থেকে অর্ডার হলে নিজে থেকে “অর্ডার হয়েছে”-তে চলে যায়।",
      ],
    },
  },
  "/admin/returns": {
    what: {
      en: "All goods that came back and money to pay back. Refunds still owed come first.",
      bn: "ফেরত আসা পণ্য আর কাস্টমারকে টাকা ফেরতের পুরো তালিকা। যে টাকা ফেরত দেওয়া বাকি তা সবার আগে দেখায়।",
    },
    steps: {
      en: [
        "To record a new return, open the order from Orders and press “Record a return” in Returns & refunds.",
        "Enter how many pieces came back. Tick “Good” and they go back into stock by themselves; untick for damaged pieces.",
        "When every item comes back, the order becomes Returned.",
        "A refund has 10 days; after that it shows red. Press “Mark refund as paid” once you pay.",
      ],
      bn: [
        "নতুন ফেরত লিখতে Orders থেকে অর্ডার খুলে “ফেরত ও Refund” অংশে “ফেরত লিখুন” চাপুন।",
        "কত পিস ফেরত এলো লিখুন। ভালো থাকলে টিক দিন, স্টকে নিজে থেকে যোগ হবে। নষ্ট হলে টিক তুলে দিন।",
        "সব পণ্য ফেরত এলে অর্ডার Returned হয়ে যায়।",
        "টাকা ফেরতের জন্য ১০ দিন সময়, তারপর লাল দেখাবে। টাকা দিলে “টাকা ফেরত দিয়েছি” চাপুন।",
      ],
    },
  },
  "/admin/customers": {
    what: { en: "Everyone who has ordered, with their order history and risk.", bn: "যারা অর্ডার করেছেন তাদের তালিকা, আগের অর্ডারের হিসাব ও রিস্ক।" },
    steps: {
      en: [
        "Risk is worked out from past cancelled and returned orders; check high-risk customers before sending a parcel.",
        "Search by name or phone number.",
        "Customers are created automatically from the phone number on their first order.",
      ],
      bn: [
        "আগের বাতিল ও ফেরত অর্ডার দেখে রিস্ক হিসাব হয়। বেশি রিস্কের কাস্টমারকে পার্সেল পাঠানোর আগে ফোন করে নিশ্চিত হন।",
        "নাম বা ফোন নম্বর দিয়ে খুঁজুন।",
        "প্রথম অর্ডারের ফোন নম্বর থেকে কাস্টমার নিজে থেকে তৈরি হয়।",
      ],
    },
  },
  "/admin/inquiries": {
    what: { en: "Project and service price requests (pools, fountains, water plants…) collect here.", bn: "প্রজেক্ট ও সার্ভিসের দামের অনুরোধ (পুল, ফোয়ারা, ওয়াটার প্ল্যান্ট…) এখানে জমা হয়।" },
    steps: {
      en: [
        "Website requests arrive as New inquiry. Requests by phone or office visit: add them with “New quotation request”.",
        "Move each one along: New inquiry → Under review → Quote sent → Work order won. If it falls through, set Closed / lost.",
        "Open “Quote details” to enter the price, how long it is valid and a PDF link. Entering a price marks it Quote sent.",
        "“WhatsApp pro-forma” opens WhatsApp with the quote already written; check it before sending.",
        "The number on the menu shows how many requests are still new.",
      ],
      bn: [
        "ওয়েবসাইটের অনুরোধ “নতুন অনুরোধ” হিসেবে আসে। ফোন বা অফিসে পাওয়া অনুরোধ “নতুন কোটেশন অনুরোধ” দিয়ে যোগ করুন।",
        "ধাপে ধাপে এগিয়ে নিন: নতুন অনুরোধ → যাচাই চলছে → কোটেশন পাঠানো → কাজ পাওয়া গেছে। কাজ না হলে “বন্ধ / হাতছাড়া” দিন।",
        "“কোটেশনের তথ্য” খুলে দাম, মেয়াদ ও PDF লিংক দিন। দাম দিলে নিজে থেকে “কোটেশন পাঠানো” হয়ে যায়।",
        "“WhatsApp-এ কোটেশন” চাপলে লেখা সহ WhatsApp খোলে; পাঠানোর আগে একবার পড়ে নিন।",
        "মেনুর সংখ্যাটি বলে কতগুলো অনুরোধ এখনো নতুন আছে।",
      ],
    },
  },
};
