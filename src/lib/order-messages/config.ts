// Shared by the server and the admin editor: keep it free of server-only imports.
import type { Bi } from "@/lib/admin-i18n";

/** Order steps that can send the customer an SMS. */
export const ORDER_MESSAGE_EVENTS = [
  "ORDER_PLACED",
  "ORDER_CONFIRMED",
  "ORDER_PROCESSING",
  "ORDER_SHIPPED",
  "ORDER_DELIVERED",
  "ORDER_CANCELLED",
  "ORDER_RETURNED",
  "ORDER_REFUNDED",
] as const;
export type OrderMessageEvent = (typeof ORDER_MESSAGE_EVENTS)[number];

export const ORDER_MESSAGE_INFO: Record<OrderMessageEvent, { label: Bi; when: Bi; defaultEnabled: boolean; defaultBody: string }> = {
  ORDER_PLACED: {
    label: { en: "Order received", bn: "অর্ডার পেয়েছি" },
    when: { en: "As soon as the customer orders (or staff add a phone order).", bn: "কাস্টমার অর্ডার দেওয়ার সাথে সাথে (বা ফোনের অর্ডার যোগ করলে)।" },
    defaultEnabled: true,
    defaultBody: "{name}, অর্ডার {order} পেয়েছি। মোট ৳{total}। আপডেট: {link}",
  },
  ORDER_CONFIRMED: {
    label: { en: "Order confirmed", bn: "অর্ডার কনফার্ম" },
    when: { en: "When an admin sets the order to Confirmed.", bn: "অ্যাডমিন অর্ডার Confirmed করলে।" },
    defaultEnabled: true,
    defaultBody: "{name}, অর্ডার {order} কনফার্ম হয়েছে। পাঠানোর সময় জানাব। - {company}",
  },
  ORDER_PROCESSING: {
    label: { en: "Packing", bn: "প্যাকিং চলছে" },
    when: { en: "When an admin sets the order to Processing.", bn: "অ্যাডমিন অর্ডার Processing করলে।" },
    defaultEnabled: false,
    defaultBody: "{name}, অর্ডার {order} প্যাকিং চলছে। - {company}",
  },
  ORDER_SHIPPED: {
    label: { en: "Sent to courier", bn: "কুরিয়ারে পাঠানো হয়েছে" },
    when: { en: "When the parcel is sent to Steadfast or the order is set to Shipped.", bn: "Steadfast-এ পাঠানো হলে বা অর্ডার Shipped করলে।" },
    defaultEnabled: true,
    defaultBody: "{name}, অর্ডার {order} কুরিয়ারে দেওয়া হয়েছে।\nট্র্যাকিং: {tracking}\nডেলিভারিতে দিতে হবে ৳{due}। - {company}",
  },
  ORDER_DELIVERED: {
    label: { en: "Delivered", bn: "ডেলিভারি হয়েছে" },
    when: { en: "When delivery is complete (also from the Steadfast webhook).", bn: "ডেলিভারি শেষ হলে (Steadfast webhook থেকেও)।" },
    defaultEnabled: true,
    defaultBody: "অর্ডার {order} ডেলিভারি হয়েছে। ধন্যবাদ! রিভিউ দিন: {link}",
  },
  ORDER_CANCELLED: {
    label: { en: "Cancelled", bn: "বাতিল" },
    when: { en: "When an admin cancels the order.", bn: "অ্যাডমিন অর্ডার বাতিল করলে।" },
    defaultEnabled: true,
    defaultBody: "{name}, অর্ডার {order} বাতিল করা হয়েছে। জানতে কল করুন {hotline}। - {company}",
  },
  ORDER_RETURNED: {
    label: { en: "Returned", bn: "ফেরত এসেছে" },
    when: { en: "When every item of the order has come back.", bn: "অর্ডারের সব প্রোডাক্ট ফেরত এলে।" },
    defaultEnabled: false,
    defaultBody: "{name}, অর্ডার {order} আমাদের কাছে ফেরত এসেছে। জানতে কল করুন {hotline}। - {company}",
  },
  ORDER_REFUNDED: {
    label: { en: "Refund paid", bn: "টাকা ফেরত দেওয়া হয়েছে" },
    when: { en: "When a refund is marked as paid.", bn: "টাকা ফেরত দেওয়া হলে।" },
    defaultEnabled: true,
    defaultBody: "{name}, অর্ডার {order}-এর ৳{refund} ফেরত দেওয়া হয়েছে। - {company}",
  },
};

export const MESSAGE_PLACEHOLDERS: { key: string; label: Bi }[] = [
  { key: "name", label: { en: "Customer's first name", bn: "কাস্টমারের নাম" } },
  { key: "order", label: { en: "Order number", bn: "অর্ডার নম্বর" } },
  { key: "total", label: { en: "Order total", bn: "মোট টাকা" } },
  { key: "due", label: { en: "Still to pay", bn: "বাকি টাকা" } },
  { key: "refund", label: { en: "Refund amount", bn: "ফেরত দেওয়া টাকা" } },
  { key: "tracking", label: { en: "Tracking code", bn: "ট্র্যাকিং কোড" } },
  { key: "courier", label: { en: "Courier", bn: "কুরিয়ার" } },
  { key: "link", label: { en: "Customer account link", bn: "অ্যাকাউন্টের লিংক" } },
  { key: "track", label: { en: "Track-order link", bn: "ট্র্যাক করার লিংক" } },
  { key: "hotline", label: { en: "Hotline", bn: "হটলাইন" } },
  { key: "company", label: { en: "Company", bn: "কোম্পানি" } },
];

export type MessageValues = Record<string, string>;

export const SAMPLE_MESSAGE_VALUES: MessageValues = {
  name: "রহিম",
  order: "MM261212-3535",
  total: "2,430",
  due: "2,430",
  refund: "1,200",
  tracking: "SF1234567",
  courier: "Steadfast",
  link: "mmswimming.com/account",
  track: "mmswimming.com/track-order",
  hotline: "01345-962009",
  company: "MM Swimming",
};

/** Fills placeholders. A line that needs a value the order does not have yet (e.g. no tracking code) is left out. */
export function renderMessage(body: string, values: MessageValues) {
  return body
    .split("\n")
    .filter((line) => ![...line.matchAll(/\{(\w+)\}/g)].some(([, key]) => key in values && !values[key]))
    .map((line) => line.replace(/\{(\w+)\}/g, (token, key: string) => (key in values ? values[key] : token)))
    .join("\n")
    .trim()
    .slice(0, 640);
}

/** Bangla SMS goes as Unicode, which fits fewer letters per billed part. */
export function smsParts(text: string) {
  const unicode = /[^\x00-\x7F]/.test(text);
  const single = unicode ? 70 : 160;
  const multi = unicode ? 67 : 153;
  return text.length <= single ? 1 : Math.ceil(text.length / multi);
}

/** Which message an order status sends. */
export const STATUS_EVENT: Record<string, OrderMessageEvent | undefined> = {
  PENDING: undefined,
  CONFIRMED: "ORDER_CONFIRMED",
  PROCESSING: "ORDER_PROCESSING",
  SHIPPED: "ORDER_SHIPPED",
  DELIVERED: "ORDER_DELIVERED",
  CANCELLED: "ORDER_CANCELLED",
  RETURNED: "ORDER_RETURNED",
};
