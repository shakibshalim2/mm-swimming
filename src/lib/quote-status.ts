import type { Bi } from "@/lib/admin-i18n";

/** Quotation pipeline (Inquiry status). Shared by the server and the admin screens. */
export const QUOTE_STATUSES = ["NEW", "CONTACTED", "QUOTED", "WON", "CLOSED"] as const;
export type QuoteStatus = (typeof QUOTE_STATUSES)[number];

export const QUOTE_STATUS_META: Record<QuoteStatus, { label: Bi; tone: "amber" | "blue" | "green" | "neutral" | "red" }> = {
  NEW: { label: { en: "New inquiry", bn: "নতুন অনুরোধ" }, tone: "amber" },
  CONTACTED: { label: { en: "Under review", bn: "যাচাই চলছে" }, tone: "blue" },
  QUOTED: { label: { en: "Quote sent", bn: "কোটেশন পাঠানো" }, tone: "blue" },
  WON: { label: { en: "Work order won", bn: "কাজ পাওয়া গেছে" }, tone: "green" },
  CLOSED: { label: { en: "Closed / lost", bn: "বন্ধ / হাতছাড়া" }, tone: "neutral" },
};

export const QUOTE_SOURCES = ["WEBSITE", "PHONE", "WHATSAPP", "OFFICE"] as const;
export const QUOTE_SOURCE_LABEL: Record<string, Bi> = {
  WEBSITE: { en: "Website form", bn: "ওয়েবসাইট ফর্ম" },
  PHONE: { en: "Phone call", bn: "ফোন কল" },
  WHATSAPP: { en: "WhatsApp", bn: "WhatsApp" },
  OFFICE: { en: "Office visit", bn: "অফিসে এসে" },
};
