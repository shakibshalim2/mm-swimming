/**
 * Business information and page text.
 * Edit this file to change contact numbers, services and other content.
 */
export const site = {
  name: "MM Swimming Pool Engineering",
  shortName: "MM Swimming",
  tagline: "আপনার স্বপ্নের সুইমিং পুল, ওয়েভ পুল, ফোয়ারা ও ওয়াটার সলিউশন এখন এক ছাদের নিচে!",
  description:
    "রিসোর্ট, হোটেল, ক্লাব, বাসা-বাড়ি ও কমার্শিয়াল প্রজেক্টের জন্য সম্পূর্ণ ওয়াটার ও পুল সলিউশন।",
  seoDescription:
    "MM Swimming Pool Engineering - Swimming Pool Design & Construction, Wave Pool, Water Fountain, Pool Chemicals, Water Purifier, WTP/RO Plant, Waterproofing and pool equipment in Bangladesh.",
  // Live address. Set NEXT_PUBLIC_SITE_URL when the real domain is ready (the Render demo URL is the fallback).
  url: process.env.NEXT_PUBLIC_SITE_URL || "https://mm-swimming.onrender.com",

  // Contact
  phone: "01345-962009",
  phoneHref: "tel:+8801345962009",
  hotline: "01345-962009",
  whatsappNumber: "8801345962009",
  email: "",
  address: "Bangladesh",
  facebookUrl: "",

  keywords: [
    "swimming pool Bangladesh",
    "swimming pool construction",
    "pool equipment",
    "pool accessories",
    "pool chemicals",
    "wave pool",
    "water fountain",
    "water purifier",
    "WTP plant",
    "RO plant",
    "waterproofing",
    "সুইমিং পুল",
    "সুইমিং পুল নির্মাণ",
    "পুল কেমিক্যাল",
    "ফোয়ারা",
    "ওয়াটার পিউরিফায়ার",
  ],

  orderNotice: "কল বা WhatsApp করে যেকোনো প্রোডাক্ট অর্ডার করুন",
} as const;

/** WhatsApp chat link. number: digits with country code (default: the shop's number). */
export function whatsappLink(message?: string, number: string = site.whatsappNumber): string {
  const base = `https://wa.me/${number}`;
  return message ? `${base}?text=${encodeURIComponent(message)}` : base;
}

export type ServiceIcon =
  | "pool"
  | "wave"
  | "fountain"
  | "chemical"
  | "purifier"
  | "plant"
  | "waterproof"
  | "landscape";

export const services: { icon: ServiceIcon; title: string; titleBn: string; text: string }[] = [
  {
    icon: "pool",
    title: "Swimming Pool Design & Construction",
    titleBn: "সুইমিং পুল ডিজাইন ও নির্মাণ",
    text: "আবাসিক, হোটেল ও রিসোর্টের জন্য পরিকল্পনা থেকে হস্তান্তর পর্যন্ত সম্পূর্ণ পুল নির্মাণ।",
  },
  {
    icon: "wave",
    title: "Wave Pool Solution",
    titleBn: "ওয়েভ পুল সলিউশন",
    text: "পার্ক ও রিসোর্টের জন্য আধুনিক ওয়েভ মেশিন ও ওয়েভ পুল সিস্টেম।",
  },
  {
    icon: "fountain",
    title: "Water Fountain Design",
    titleBn: "ওয়াটার ফাউন্টেন ডিজাইন",
    text: "LED লাইটিংসহ ডেকোরেটিভ, মিউজিক্যাল ও ল্যান্ডস্কেপ ফোয়ারা।",
  },
  {
    icon: "chemical",
    title: "Swimming Pool Chemicals Supply",
    titleBn: "পুল কেমিক্যাল সাপ্লাই",
    text: "ক্লোরিন, অ্যালজি কন্ট্রোল, ক্ল্যারিফায়ার ও পানি পরীক্ষার কিট।",
  },
  {
    icon: "purifier",
    title: "Water Purifier System",
    titleBn: "ওয়াটার পিউরিফায়ার সিস্টেম",
    text: "বাসা, অফিস ও কারখানার জন্য নিরাপদ খাবার পানির ব্যবস্থা।",
  },
  {
    icon: "plant",
    title: "Water Treatment Plant (WTP/RO Plant)",
    titleBn: "ওয়াটার ট্রিটমেন্ট প্লান্ট (WTP/RO)",
    text: "শিল্প ও বাণিজ্যিক প্রজেক্টের জন্য WTP ও RO প্লান্ট স্থাপন ও রক্ষণাবেক্ষণ।",
  },
  {
    icon: "waterproof",
    title: "Waterproofing, Heat Proofing & Damp Proofing",
    titleBn: "ওয়াটারপ্রুফিং, হিট ও ড্যাম্প প্রুফিং",
    text: "ছাদ, পুল ও বেসমেন্টের জন্য দীর্ঘস্থায়ী প্রুফিং সমাধান।",
  },
  {
    icon: "landscape",
    title: "Landscape & Exterior Beautification",
    titleBn: "ল্যান্ডস্কেপ ও এক্সটেরিয়র সৌন্দর্যবর্ধন",
    text: "পুলের চারপাশ, বাগান ও বাইরের অংশের নান্দনিক ডিজাইন।",
  },
];

export const highlights = [
  { title: "আধুনিক প্রযুক্তি", text: "সর্বশেষ যন্ত্রপাতি ও মানসম্মত উপকরণ" },
  { title: "দক্ষ ইঞ্জিনিয়ার টিম", text: "অভিজ্ঞ প্রকৌশলী ও প্রশিক্ষিত টেকনিশিয়ান" },
  { title: "দীর্ঘস্থায়ী ও মানসম্মত কাজ", text: "প্রতিটি প্রজেক্টে মান নিয়ন্ত্রণ" },
  { title: "বিক্রয়োত্তর সেবা নিশ্চিত", text: "ইনস্টলেশনের পরও রক্ষণাবেক্ষণ ও সাপোর্ট" },
] as const;

export const clientTypes = ["রিসোর্ট", "হোটেল", "ক্লাব", "বাসা-বাড়ি", "কমার্শিয়াল প্রজেক্ট"] as const;
