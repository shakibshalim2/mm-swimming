"use client";

/**
 * Sends e-commerce events to Meta Pixel and Google Tag Manager.
 * Does nothing until a Pixel ID / GTM ID is saved in Admin → Settings.
 */

type Fbq = (...args: unknown[]) => void;

declare global {
  interface Window {
    fbq?: Fbq;
    dataLayer?: Record<string, unknown>[];
  }
}

export type TrackItem = {
  id: string;
  name: string;
  price: number;
  quantity: number;
  variant?: string | null;
};

type EventName = "ViewContent" | "AddToCart" | "InitiateCheckout" | "Purchase" | "Search" | "Contact" | "Lead";

const GA4_EVENT: Record<EventName, string> = {
  ViewContent: "view_item",
  AddToCart: "add_to_cart",
  InitiateCheckout: "begin_checkout",
  Purchase: "purchase",
  Search: "search",
  Contact: "contact",
  Lead: "generate_lead",
};

export function track(
  event: EventName,
  data: { items?: TrackItem[]; value?: number; orderId?: string; searchTerm?: string } = {},
) {
  if (typeof window === "undefined") return;
  const currency = "BDT";
  const items = data.items ?? [];
  const value = data.value ?? items.reduce((n, i) => n + i.price * i.quantity, 0);

  try {
    window.fbq?.("track", event, {
      currency,
      value,
      content_type: "product",
      content_ids: items.map((i) => i.id),
      contents: items.map((i) => ({ id: i.id, quantity: i.quantity, item_price: i.price })),
      num_items: items.reduce((n, i) => n + i.quantity, 0),
      ...(data.searchTerm ? { search_string: data.searchTerm } : {}),
    }, data.orderId ? { eventID: data.orderId } : undefined);
  } catch {
    // tracking must never break the page
  }

  if (window.dataLayer) {
    window.dataLayer.push({ ecommerce: null });
    window.dataLayer.push({
      event: GA4_EVENT[event],
      ...(data.searchTerm ? { search_term: data.searchTerm } : {}),
      ecommerce: {
        currency,
        value,
        ...(data.orderId ? { transaction_id: data.orderId } : {}),
        items: items.map((i) => ({
          item_id: i.id,
          item_name: i.name,
          item_variant: i.variant ?? undefined,
          price: i.price,
          quantity: i.quantity,
        })),
      },
    });
  }
}
