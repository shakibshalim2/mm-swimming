import type { AdminGuide } from "./types";

export const shopGuides: Record<string, AdminGuide> = {
  "/admin/products": {
    what: { en: "Prices, photos and what the website shows for each product.", bn: "প্রোডাক্টের দাম, ছবি আর ওয়েবসাইটে কী দেখাবে তা এখানে ঠিক করা হয়।" },
    steps: {
      en: [
        "New product adds a product; the pencil icon edits price, photos or text.",
        "The first photo is the cover. Add sizes or colours as variants, each with its own price and stock.",
        "Hidden products stay off the website but old orders keep them.",
        "Fill in the buying price so Profit & Loss is correct.",
      ],
      bn: [
        "New product চাপলে নতুন প্রোডাক্ট যোগ হয়। পেন্সিল আইকন দিয়ে দাম, ছবি বা লেখা বদলান।",
        "প্রথম ছবিটি কভার হয়। সাইজ বা রঙ থাকলে variant হিসেবে যোগ করুন, প্রতিটির আলাদা দাম ও স্টক থাকে।",
        "Hidden করলে প্রোডাক্ট ওয়েবসাইট থেকে সরে যায়, কিন্তু পুরোনো অর্ডারে থেকে যায়।",
        "কেনা দাম বসান, তাহলে লাভ-ক্ষতির হিসাব ঠিক আসবে।",
      ],
    },
  },
  "/admin/products/new": {
    what: { en: "Add a new product to the website.", bn: "ওয়েবসাইটে নতুন প্রোডাক্ট যোগ করুন।" },
    steps: {
      en: [
        "Name, category, price and at least one photo are needed.",
        "Add variants if the product comes in sizes or colours.",
        "A YouTube link or MP4 video shows on the product page.",
      ],
      bn: [
        "নাম, ক্যাটাগরি, দাম আর অন্তত একটি ছবি লাগবে।",
        "সাইজ বা রঙ থাকলে variant যোগ করুন।",
        "YouTube লিঙ্ক বা MP4 ভিডিও দিলে প্রোডাক্টের পাতায় দেখাবে।",
      ],
    },
  },
  "/admin/inventory": {
    what: { en: "How many of each product are left, and what sold in the last 30 days.", bn: "কোন প্রোডাক্ট কত পিস আছে আর গত ৩০ দিনে কত বিক্রি হলো।" },
    steps: {
      en: [
        "Change the stock number and save; match it with the real count in your store.",
        "Low and out-of-stock items are shown first so you know what to reorder.",
      ],
      bn: [
        "স্টকের সংখ্যা বদলে Save চাপুন। দোকানের আসল গোনার সাথে মিলিয়ে রাখুন।",
        "কম বা শেষ হয়ে যাওয়া প্রোডাক্ট আগে দেখায়, যাতে বোঝা যায় কী আবার আনতে হবে।",
      ],
    },
  },
  "/admin/categories": {
    what: { en: "The product groups shown in the website menu and filters.", bn: "ওয়েবসাইটের মেনু ও ফিল্টারে প্রোডাক্টের যে ভাগগুলো দেখায়।" },
    steps: {
      en: [
        "There are two levels: a main category and sub-categories under it.",
        "A category that still has products cannot be deleted; move the products first.",
        "The website filters update by themselves when you add a category.",
      ],
      bn: [
        "দুই স্তর আছে: প্রধান ক্যাটাগরি আর তার নিচে sub-category।",
        "যে ক্যাটাগরিতে প্রোডাক্ট আছে তা মোছা যায় না, আগে প্রোডাক্টগুলো সরান।",
        "নতুন ক্যাটাগরি যোগ করলে ওয়েবসাইটের ফিল্টার নিজে থেকে বদলে যায়।",
      ],
    },
  },
  "/admin/coupons": {
    what: { en: "Create and switch off discount codes for customers.", bn: "কাস্টমারের জন্য ছাড়ের কোড এখান থেকে বানানো ও বন্ধ করা যায়।" },
    steps: {
      en: [
        "Set the code, the discount (taka or %), the end date and how many times it can be used.",
        "The customer types the code at checkout. The discount applies to products only, not delivery.",
        "A coupon that has been used cannot be deleted; switch it off instead.",
      ],
      bn: [
        "কোড, ছাড়ের পরিমাণ (টাকা বা %), মেয়াদ আর কতবার ব্যবহার করা যাবে তা ঠিক করুন।",
        "কাস্টমার চেকআউটে কোড লিখলে ছাড় বসে। ছাড় শুধু প্রোডাক্টের দামে, ডেলিভারি চার্জে না।",
        "যে কুপন ব্যবহার হয়েছে তা মোছা যায় না, বন্ধ করে রাখা যায়।",
      ],
    },
  },
  "/admin/seo": {
    what: { en: "The links to give Google and Meta, and which products need more information.", bn: "Google ও Meta-কে দেওয়ার লিংক, আর কোন প্রোডাক্টের তথ্য অসম্পূর্ণ তা দেখায়।" },
    steps: {
      en: [
        "Give the Sitemap link to Google Search Console.",
        "Give the Product feed link to Google Merchant Center and Meta (Facebook) Catalog as a scheduled feed.",
        "Fix the products in the list (photos, description, product code): better information sells and ranks better.",
      ],
      bn: [
        "Sitemap লিংকটি Google Search Console-এ দিন।",
        "প্রোডাক্ট ফিড লিংকটি Google Merchant Center ও Meta (Facebook) Catalog-এ scheduled feed হিসেবে দিন।",
        "তালিকার প্রোডাক্টগুলোর ছবি, বিবরণ, কোড ঠিক করুন; তথ্য ভালো হলে বিক্রি ও Google-এ অবস্থান দুটোই ভালো হয়।",
      ],
    },
  },
  "/admin/reviews": {
    what: { en: "Reviews customers wrote from their account. They show on the website only after you approve them.", bn: "কাস্টমার তার account থেকে যে রিভিউ লিখেছেন। অনুমোদন করলে তবেই ওয়েবসাইটে দেখায়।" },
    steps: {
      en: ["Approve good reviews, hide wrong or rude ones.", "Only customers with a delivered order can write a review."],
      bn: ["ঠিক রিভিউ Approve করুন, ভুল বা খারাপ রিভিউ লুকিয়ে রাখুন।", "শুধু যাদের অর্ডার Delivered হয়েছে তারাই রিভিউ লিখতে পারেন।"],
    },
  },
};
