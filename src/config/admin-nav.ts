import {
  Banknote,
  Bot,
  Boxes,
  ChartPie,
  CircleHelp,
  ClipboardList,
  FileText,
  History,
  Inbox,
  LayoutDashboard,
  Megaphone,
  MessageSquareMore,
  MessageSquareText,
  Package,
  PackageX,
  PlugZap,
  SearchCheck,
  Settings,
  ShoppingBag,
  Sparkles,
  Star,
  Tags,
  TicketPercent,
  TrendingUp,
  Users,
  UsersRound,
  Wallet,
} from "lucide-react";
import type { Bi } from "@/lib/admin-i18n";
import type { Permission } from "@/lib/permissions";

export type AdminNavItem = {
  href: string;
  label: Bi;
  /** One short line under the label: what the section is for */
  hint: Bi;
  icon: typeof LayoutDashboard;
  exact?: boolean;
  perm?: Permission;
  ownerOnly?: boolean;
  badge?: "inquiries";
};

export const adminNav: { title: Bi; items: AdminNavItem[] }[] = [
  {
    title: { en: "Sales", bn: "বিক্রি" },
    items: [
      { href: "/admin", label: { en: "Dashboard", bn: "ড্যাশবোর্ড" }, hint: { en: "Today at a glance", bn: "আজকের কাজের সারসংক্ষেপ" }, icon: LayoutDashboard, exact: true, perm: "dashboard" },
      { href: "/admin/overview", label: { en: "Order Overview", bn: "অর্ডার ওভারভিউ" }, hint: { en: "Order numbers for any period", bn: "যেকোনো সময়ের অর্ডারের হিসাব" }, icon: ChartPie, perm: "dashboard" },
      { href: "/admin/orders", label: { en: "Orders", bn: "অর্ডার" }, hint: { en: "Orders, payment & courier", bn: "অর্ডার, পেমেন্ট ও কুরিয়ার" }, icon: ClipboardList, perm: "orders" },
      { href: "/admin/checkouts", label: { en: "Incomplete checkouts", bn: "অসম্পূর্ণ চেকআউট" }, hint: { en: "Gave a number, didn't order", bn: "নম্বর দিয়েছেন, অর্ডার করেননি" }, icon: ShoppingBag, perm: "orders" },
      { href: "/admin/returns", label: { en: "Returns & refunds", bn: "ফেরত ও Refund" }, hint: { en: "Goods back, money owed", bn: "ফেরত পণ্য ও টাকা ফেরত" }, icon: PackageX, perm: "orders" },
      { href: "/admin/customers", label: { en: "Customers", bn: "কাস্টমার" }, hint: { en: "Buyers and their risk", bn: "ক্রেতার তালিকা ও রিস্ক" }, icon: Users, perm: "customers" },
      { href: "/admin/inquiries", label: { en: "Quotations", bn: "কোটেশন" }, hint: { en: "Project & service requests", bn: "প্রজেক্ট ও সার্ভিসের অনুরোধ" }, icon: Inbox, perm: "inquiries", badge: "inquiries" },
    ],
  },
  {
    title: { en: "Accounts & marketing", bn: "হিসাব ও মার্কেটিং" },
    items: [
      { href: "/admin/ai-report", label: { en: "Daily Report", bn: "ডেইলি রিপোর্ট" }, hint: { en: "The day's numbers + AI advice", bn: "দিনের হিসাব ও AI পরামর্শ" }, icon: Sparkles, perm: "profit" },
      { href: "/admin/profit", label: { en: "Profit & Loss", bn: "লাভ-ক্ষতি" }, hint: { en: "Income, costs and real profit", bn: "আয়, খরচ ও আসল লাভ" }, icon: TrendingUp, perm: "profit" },
      { href: "/admin/ads", label: { en: "Meta Ads", bn: "মেটা অ্যাডস" }, hint: { en: "Campaign spend & results", bn: "ক্যাম্পেইনের খরচ ও ফলাফল" }, icon: Megaphone, perm: "ads" },
      { href: "/admin/ad-spends", label: { en: "Ad Spends", bn: "বিজ্ঞাপন খরচ" }, hint: { en: "Daily advertising costs", bn: "প্রতিদিনের বিজ্ঞাপন খরচ" }, icon: Wallet, perm: "ads" },
      { href: "/admin/steadfast-payments", label: { en: "Steadfast Payments", bn: "স্টেডফাস্ট পেমেন্ট" }, hint: { en: "Money paid out by the courier", bn: "কুরিয়ার থেকে পাওয়া টাকা" }, icon: Banknote, perm: "profit" },
    ],
  },
  {
    title: { en: "Shop", bn: "শপ" },
    items: [
      { href: "/admin/products", label: { en: "Products", bn: "প্রোডাক্ট" }, hint: { en: "Prices, photos, new products", bn: "দাম, ছবি ও নতুন প্রোডাক্ট" }, icon: Package, perm: "products" },
      { href: "/admin/inventory", label: { en: "Inventory", bn: "স্টক" }, hint: { en: "How many of each are left", bn: "কোন পণ্য কত পিস আছে" }, icon: Boxes, perm: "products" },
      { href: "/admin/categories", label: { en: "Categories", bn: "ক্যাটাগরি" }, hint: { en: "Menu groups of products", bn: "মেনুর ক্যাটাগরি ও ভাগ" }, icon: Tags, perm: "categories" },
      { href: "/admin/coupons", label: { en: "Coupons", bn: "কুপন" }, hint: { en: "Discount codes", bn: "ছাড়ের কোড" }, icon: TicketPercent, perm: "products" },
      { href: "/admin/seo", label: { en: "SEO", bn: "SEO" }, hint: { en: "Google & product feed", bn: "Google ও প্রোডাক্ট ফিড" }, icon: SearchCheck, perm: "products" },
      { href: "/admin/reviews", label: { en: "Reviews", bn: "রিভিউ" }, hint: { en: "Approve customer reviews", bn: "কাস্টমারের রিভিউ অনুমোদন" }, icon: MessageSquareText, perm: "reviews" },
    ],
  },
  {
    title: { en: "Website", bn: "ওয়েবসাইট" },
    items: [
      { href: "/admin/pages", label: { en: "Pages & Photos", bn: "পেজ ও ছবি" }, hint: { en: "Page text, photos, on/off", bn: "পেজের লেখা, ছবি ও On/Off" }, icon: FileText, perm: "pages" },
      { href: "/admin/testimonials", label: { en: "Testimonials", bn: "টেস্টিমোনিয়াল" }, hint: { en: "Customer words on the home page", bn: "হোম পেজে কাস্টমারের কথা" }, icon: Star, perm: "pages" },
      { href: "/admin/faq", label: { en: "FAQ", bn: "প্রশ্নোত্তর" }, hint: { en: "Questions & answers on the site", bn: "ওয়েবসাইটের প্রশ্ন ও উত্তর" }, icon: CircleHelp, perm: "pages" },
      { href: "/admin/chat", label: { en: "Website chat & AI", bn: "চ্যাট ও AI" }, hint: { en: "Help bubble, WhatsApp, AI facts", bn: "চ্যাট বাটন, WhatsApp ও AI তথ্য" }, icon: Bot, perm: "settings" },
      // Everyone can open Settings to change their own password
      { href: "/admin/settings", label: { en: "Settings", bn: "সেটিংস" }, hint: { en: "Delivery charge, info, password", bn: "ডেলিভারি চার্জ, তথ্য ও পাসওয়ার্ড" }, icon: Settings },
      { href: "/admin/sms", label: { en: "Messages & SMS", bn: "মেসেজ ও SMS" }, hint: { en: "What customers get at each step", bn: "প্রতিটি ধাপে কাস্টমার কী মেসেজ পাবেন" }, icon: MessageSquareMore, perm: "sms" },
      { href: "/admin/integrations", label: { en: "Integrations", bn: "ইন্টিগ্রেশন" }, hint: { en: "Steadfast, AI & other keys", bn: "Steadfast, AI ও অন্যান্য key" }, icon: PlugZap, perm: "integrations" },
    ],
  },
  {
    title: { en: "Team", bn: "টিম" },
    items: [
      { href: "/admin/team", label: { en: "Team", bn: "টিম" }, hint: { en: "Admins and their access", bn: "অ্যাডমিন ও তাদের অ্যাক্সেস" }, icon: UsersRound, ownerOnly: true },
      { href: "/admin/activity", label: { en: "Activity history", bn: "কাজের ইতিহাস" }, hint: { en: "Who did what, and when", bn: "কে কখন কী করেছে" }, icon: History, ownerOnly: true },
    ],
  },
];

export const adminNavItems = adminNav.flatMap((g) => g.items);

export const isNavActive = (pathname: string, l: Pick<AdminNavItem, "href" | "exact">) =>
  l.exact ? pathname === l.href : pathname === l.href || pathname.startsWith(l.href + "/");

/** The nav item a path belongs to (longest match), for page titles and guides */
export const navItemFor = (pathname: string) =>
  adminNavItems.filter((l) => isNavActive(pathname, l)).sort((a, b) => b.href.length - a.href.length)[0];
