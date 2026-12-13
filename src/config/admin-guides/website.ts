import type { AdminGuide } from "./types";

export const websiteGuides: Record<string, AdminGuide> = {
  "/admin/pages": {
    what: { en: "Change website text and photos without touching code, and switch policy pages on or off.", bn: "code-এ না গিয়েই ওয়েবসাইটের লেখা ও ছবি বদলানো যায়, নীতিমালার পেজ চালু বা বন্ধ করা যায়।" },
    steps: {
      en: [
        "Edit a policy page, write, then save; the website changes at once.",
        "Turning a page off removes it and its menu link from the website.",
        "The home page 'kinds of work' photos are changed here too.",
      ],
      bn: [
        "যে পেজ বদলাতে চান তার Edit চাপুন, লিখে Save করুন। ওয়েবসাইটে সাথে সাথে বদলে যাবে।",
        "কোনো পেজ বন্ধ করলে সেটি আর তার মেনুর লিঙ্ক ওয়েবসাইট থেকে সরে যায়।",
        "হোম পেজের কাজের ধরনের ছবিগুলোও এখান থেকে বদলানো যায়।",
      ],
    },
  },
  "/admin/testimonials": {
    what: { en: "What customers say about you, shown on the home page.", bn: "হোম পেজে দেখানো কাস্টমারদের মতামত।" },
    steps: {
      en: ["Add the customer's name, place and words.", "Hidden testimonials stay saved but do not show."],
      bn: ["কাস্টমারের নাম, জায়গা আর তার কথা লিখে যোগ করুন।", "লুকানো টেস্টিমোনিয়াল সেভ থাকে কিন্তু ওয়েবসাইটে দেখায় না।"],
    },
  },
  "/admin/faq": {
    what: { en: "The questions and answers shown on the website and used by the help chat.", bn: "ওয়েবসাইটে দেখানো প্রশ্ন-উত্তর, যা হেল্প চ্যাটও ব্যবহার করে।" },
    steps: {
      en: ["Add a question and its answer, then save.", "Turn a question off to hide it for a while."],
      bn: ["প্রশ্ন আর তার উত্তর লিখে Save করুন।", "কোনো প্রশ্ন সাময়িকভাবে লুকাতে সেটি বন্ধ করুন।"],
    },
  },
  "/admin/chat": {
    what: { en: "Everything about the chat bubble in the website's corner: its text, WhatsApp number and the AI chat.", bn: "ওয়েবসাইটের কোণার চ্যাট বাটনের লেখা, WhatsApp নম্বর আর AI চ্যাট এখান থেকে ঠিক করা হয়।" },
    steps: {
      en: [
        "Change what you need and press Save; the website changes at once.",
        "The AI reads products, prices, stock, categories, FAQs and the address by itself; new products need nothing extra.",
        "Delivery details and anything else that is nowhere on the site: write it under “Extra facts”.",
        "To turn the AI off, switch it off in Integrations; then the bubble shows FAQs and WhatsApp only.",
      ],
      bn: [
        "যা বদলাতে চান লিখে Save চাপুন। ওয়েবসাইটে সাথে সাথে বদলে যাবে।",
        "AI প্রোডাক্ট, দাম, স্টক, ক্যাটাগরি, FAQ ও ঠিকানা নিজেই পড়ে নেয়। নতুন প্রোডাক্ট যোগ করলে আলাদা কিছু করতে হয় না।",
        "যে তথ্য ওয়েবসাইটের অন্য কোথাও নেই তা “বাড়তি তথ্য” ঘরে লিখে রাখুন।",
        "AI বন্ধ করতে Integrations-এ বন্ধ করুন। তখন বাটনটি শুধু FAQ আর WhatsApp দেখাবে।",
      ],
    },
  },
  "/admin/settings": {
    what: { en: "Delivery charges, contact details, bKash and your own password.", bn: "ডেলিভারি চার্জ, যোগাযোগের তথ্য, bKash আর নিজের পাসওয়ার্ড এখানে বদলানো হয়।" },
    steps: {
      en: [
        "Delivery charge and delivery time for inside and outside Dhaka are used at checkout at once.",
        "Turn on bKash Send Money and enter the number to let customers pay in advance.",
        "Meta Pixel and Google Tag Manager IDs go under Tracking.",
        "A new password must be at least 10 characters; other devices are signed out.",
      ],
      bn: [
        "ঢাকার ভিতরে ও বাইরের ডেলিভারি চার্জ আর সময় সাথে সাথে চেকআউটে বসে যায়।",
        "অগ্রিম নিতে bKash Send Money চালু করে নম্বর বসান।",
        "Meta Pixel আর Google Tag Manager-এর ID Tracking অংশে বসান।",
        "নতুন পাসওয়ার্ড কমপক্ষে ১০ অক্ষরের হতে হবে। বদলালে অন্য সব ডিভাইস থেকে লগআউট হবে।",
      ],
    },
  },
  "/admin/sms": {
    what: {
      en: "Which SMS a customer gets at each order step, the SMS gateway key, and a log of what was sent.",
      bn: "অর্ডারের কোন ধাপে কাস্টমার কী মেসেজ পাবেন, SMS গেটওয়ের key, আর কী পাঠানো হলো তার লগ।",
    },
    steps: {
      en: [
        "Enter the BulkSMSBD API key and sender ID, then send a test SMS. Until then, use the WhatsApp buttons on each order.",
        "Change each step's text and press Save. The preview shows what the customer will see.",
        "Tap a {placeholder} button to put the customer's name, order number and so on into the text; real values fill in when it is sent.",
        "Turn a step off if you don't want that message.",
        "A Bangla SMS longer than 70 letters costs more than one SMS, so keep it short.",
      ],
      bn: [
        "BulkSMSBD-এর API key আর Sender ID বসিয়ে একটি টেস্ট SMS পাঠান। ততক্ষণ প্রতিটি অর্ডারের WhatsApp বোতাম ব্যবহার করুন।",
        "প্রতিটি ধাপের লেখা বদলে Save চাপুন। পাশে কাস্টমার কেমন দেখবেন তা দেখা যায়।",
        "{placeholder} বোতাম চাপলে নাম, অর্ডার নম্বরের মতো তথ্য লেখায় বসে যায়; পাঠানোর সময় আসল তথ্য দিয়ে বদলে যাবে।",
        "কোনো ধাপে মেসেজ না চাইলে সেটি বন্ধ করুন।",
        "বাংলা SMS ৭০ অক্ষরের বেশি হলে একাধিক SMS-এর খরচ হয়, তাই লেখা ছোট রাখুন।",
      ],
    },
  },
  "/admin/integrations": {
    what: { en: "Enter the keys for Steadfast, the AI assistant and other services here; that connection turns on at once.", bn: "Steadfast, AI সহকারী ও অন্যান্য সার্ভিসের key এখানে বসালেই সেই সংযোগ চালু হয়ে যায়।" },
    steps: {
      en: [
        "Type the key and save. You never need to touch code or the server.",
        "Keys are stored encrypted and are never shown again in full.",
        "Leave a box empty to keep the saved key; Remove deletes it and turns that connection off.",
      ],
      bn: [
        "key লিখে Save চাপুন। code বা server-এ হাত দিতে হবে না।",
        "key এনক্রিপ্ট করে রাখা হয়, পরে আর পুরোটা দেখায় না।",
        "ঘর খালি রাখলে আগের key থেকে যায়। Remove চাপলে key মুছে যায় এবং সংযোগ বন্ধ হয়।",
      ],
    },
  },
  "/admin/team": {
    what: { en: "Give other people admin access and choose what they can open. Only the main admin sees this page.", bn: "অন্যকে অ্যাডমিন অ্যাক্সেস দিন আর কে কোন অংশ খুলতে পারবে ঠিক করুন। এই পাতা শুধু মূল অ্যাডমিন দেখেন।" },
    steps: {
      en: [
        "Add admin: name, email, password and the sections they may open. Deleting needs a separate tick.",
        "Ask them to change the password after their first login.",
        "Removing someone signs them out of every device; their history stays.",
      ],
      bn: [
        "Add admin চেপে নাম, ইমেইল, পাসওয়ার্ড আর কোন কোন অংশ খুলতে পারবে তা দিন। মোছার অনুমতি আলাদা টিক দিয়ে দিতে হয়।",
        "প্রথম লগইনের পর তাকে নিজের পাসওয়ার্ড বদলাতে বলুন।",
        "কাউকে সরালে সব ডিভাইস থেকে সাথে সাথে লগআউট হয়, আগের ইতিহাস থেকে যায়।",
      ],
    },
  },
  "/admin/activity": {
    what: { en: "Who did what and when: logins, order changes, product edits. Only the main admin sees it.", bn: "কে কখন কী করেছে: লগইন, অর্ডার বদল, প্রোডাক্ট এডিট। শুধু মূল অ্যাডমিন দেখেন।" },
    steps: {
      en: ["Filter by person, section and date.", "Open a row for the full details of the change."],
      bn: ["ব্যক্তি, অংশ ও তারিখ দিয়ে ফিল্টার করুন।", "কোনো সারি খুললে কী বদলেছে তার পুরো বিবরণ দেখা যায়।"],
    },
  },
};
