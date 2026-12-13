/**
 * Admin panel sections a sub-admin can be given access to.
 * Main admins (role OWNER) always have everything, plus Team and Activity history.
 */
export const PERMISSIONS = [
  { key: "dashboard", label: "Dashboard", hint: "বিক্রির হিসাব ও সারসংক্ষেপ", hintEn: "Sales numbers and summary", href: "/admin" },
  { key: "orders", label: "Orders", hint: "অর্ডার দেখা, এডিট, নতুন অর্ডার, কুরিয়ার, প্রিন্ট, CSV", hintEn: "View and edit orders, new orders, courier, print, CSV", href: "/admin/orders" },
  { key: "customers", label: "Customers", hint: "কাস্টমার লিস্ট ও তাদের অর্ডারের হিসাব", hintEn: "Customer list and their order history", href: "/admin/customers" },
  { key: "inquiries", label: "Inquiries", hint: "Contact পেজের সার্ভিস/কোটেশন রিকোয়েস্ট", hintEn: "Service/quote requests from the Contact page", href: "/admin/inquiries" },
  { key: "products", label: "Products", hint: "প্রোডাক্ট যোগ, এডিট, দাম, স্টক, ছবি", hintEn: "Add and edit products, prices, stock, photos", href: "/admin/products" },
  { key: "categories", label: "Categories", hint: "ক্যাটাগরি যোগ ও এডিট", hintEn: "Add and edit categories", href: "/admin/categories" },
  { key: "profit", label: "Profit & Loss", hint: "লাভ-ক্ষতি, কেনা দাম ও খরচের হিসাব", hintEn: "Profit & loss, buying prices and costs", href: "/admin/profit" },
  { key: "ads", label: "Meta Ads", hint: "Facebook/Instagram বিজ্ঞাপনের খরচ ও ফলাফল", hintEn: "Facebook/Instagram ad spend and results", href: "/admin/ads" },
  { key: "reviews", label: "Reviews", hint: "কাস্টমারের প্রোডাক্ট রিভিউ অনুমোদন, লুকানো ও উত্তর", hintEn: "Approve, hide and reply to product reviews", href: "/admin/reviews" },
  { key: "pages", label: "Pages & Photos", hint: "Privacy/Shipping/Return/Terms পেজ ও হোমপেজের ছবি", hintEn: "Privacy/Shipping/Return/Terms pages and home photos", href: "/admin/pages" },
  { key: "settings", label: "Settings", hint: "ডেলিভারি চার্জ, নোটিশ, যোগাযোগের তথ্য, Pixel/GTM", hintEn: "Delivery charge, notice, contact info, Pixel/GTM", href: "/admin/settings" },
  { key: "sms", label: "SMS", hint: "SMS API key, অর্ডার/ডেলিভারি/OTP মেসেজ ও SMS লগ", hintEn: "SMS API key, order/delivery/OTP messages and SMS log", href: "/admin/sms" },
  { key: "integrations", label: "Integrations", hint: "Steadfast API key ও webhook token", hintEn: "Steadfast API key and webhook token", href: "/admin/integrations" },
  { key: "delete", label: "Delete", hint: "যে সেকশনে access আছে সেখানে কিছু ডিলিট করতে পারবেন", hintEn: "Delete things in the sections they can open", href: null },
] as const;

export type Permission = (typeof PERMISSIONS)[number]["key"];
export const PERMISSION_KEYS = PERMISSIONS.map((p) => p.key) as Permission[];

export type AccessHolder = { role: "OWNER" | "STAFF"; permissions: string[] };

export function hasPermission(user: AccessHolder, permission: Permission): boolean {
  return user.role === "OWNER" || user.permissions.includes(permission);
}

/** Every section except deleting. */
export function hasFullAccess(user: AccessHolder): boolean {
  return user.role === "OWNER" || PERMISSION_KEYS.every((k) => user.permissions.includes(k));
}

/** Where to send a user after login: the first section they can open. */
export function firstAllowedHref(user: AccessHolder): string | null {
  for (const p of PERMISSIONS) if (p.href && hasPermission(user, p.key)) return p.href;
  return null;
}
