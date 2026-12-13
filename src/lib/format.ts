const takaFormatter = new Intl.NumberFormat("en-IN", { maximumFractionDigits: 0 });

/** 2500 -> "৳2,500" */
export function formatPrice(amount: number): string {
  return `৳${takaFormatter.format(amount)}`;
}

/** The price a customer actually pays. */
export function effectivePrice(item: { price: number; salePrice: number | null }): number {
  return item.salePrice !== null && item.salePrice < item.price ? item.salePrice : item.price;
}

export function discountPercent(item: { price: number; salePrice: number | null }): number {
  if (item.salePrice === null || item.salePrice >= item.price || item.price <= 0) return 0;
  return Math.round(((item.price - item.salePrice) / item.price) * 100);
}

/** Product names look like "Algae Brush | Size: 18 inch | Pool brush". */
export function splitProductName(name: string): { title: string; subtitle: string } {
  const [title, ...rest] = name.split("|").map((s) => s.trim()).filter(Boolean);
  return { title: title ?? name, subtitle: rest.join(" · ") };
}

const dateFormatter = new Intl.DateTimeFormat("en-GB", {
  day: "2-digit",
  month: "short",
  year: "numeric",
  hour: "2-digit",
  minute: "2-digit",
  timeZone: "Asia/Dhaka",
});

export function formatDateTime(date: Date | string): string {
  return dateFormatter.format(new Date(date));
}

/** Bangladeshi mobile numbers: 01XXXXXXXXX (also accepts +880 / 880 prefix). */
/** Bangla digits (০-৯) to English digits. Customers often type numbers in Bangla. */
export function toEnglishDigits(input: string): string {
  return input.replace(/[০-৯]/g, (d) => String(d.charCodeAt(0) - 0x09e6));
}

/**
 * Accepts 01712345678, +880 1712-345678, 8801712345678, 1712345678 and the same in Bangla digits.
 * Returns the 11-digit local number, or null if it isn't a valid Bangladeshi mobile number.
 */
export function normalizeBdPhone(input: string): string | null {
  const digits = toEnglishDigits(input).replace(/[^0-9]/g, "");
  let local = digits.startsWith("880") ? digits.slice(2) : digits;
  if (/^1[3-9]\d{8}$/.test(local)) local = `0${local}`;
  return /^01[3-9]\d{8}$/.test(local) ? local : null;
}

/** True when the date has already gone by (e.g. a refund or quote deadline). */
export const isPast = (d: Date | null | undefined): boolean => !!d && d.getTime() < Date.now();
