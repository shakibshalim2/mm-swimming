import "server-only";
import type { Prisma } from "@/generated/prisma/client";
import { prisma } from "@/lib/db";
import { clientIp } from "@/lib/rate-limit";

export type ActivitySection =
  | "auth"
  | "orders"
  | "customers"
  | "inquiries"
  | "products"
  | "categories"
  | "settings"
  | "pages"
  | "ads"
  | "integrations"
  | "reviews"
  | "sms"
  | "team";

// id null = done by the system (e.g. the Steadfast webhook)
type Actor = { id: number | null; name: string; email: string };
export const SYSTEM_STEADFAST: Actor = { id: null, name: "Steadfast (auto)", email: "webhook" };

export type ActivityEntry = {
  action: string;
  section: ActivitySection;
  summary: string;
  entityId?: string | number | null;
  details?: Prisma.InputJsonValue;
};

/** Records who did what. Never throws: a logging problem must not break the admin's action. */
export async function logActivity(actor: Actor, entry: ActivityEntry): Promise<void> {
  try {
    await prisma.activityLog.create({
      data: {
        adminId: actor.id,
        adminName: actor.name,
        adminEmail: actor.email,
        action: entry.action,
        section: entry.section,
        entityId: entry.entityId == null ? null : String(entry.entityId),
        summary: entry.summary.slice(0, 500),
        details: entry.details,
        ip: await clientIp().catch(() => null),
      },
    });
  } catch (err) {
    console.error("activity log failed", err);
  }
}

type Plain = string | number | boolean | null | undefined | Date;
type Json = string | number | boolean | null;

/** Fields that changed, as { field: [before, after] }. Returns null when nothing changed. */
export function changes<T extends Record<string, unknown>>(before: T, after: Partial<Record<keyof T, Plain>>): Record<string, [Json, Json]> | null {
  const out: Record<string, [Json, Json]> = {};
  for (const key of Object.keys(after)) {
    const a = after[key] as Plain;
    const b = before[key] as Plain;
    const norm = (v: Plain): Json => (v instanceof Date ? v.toISOString() : v === "" || v === undefined ? null : v);
    if (norm(a) !== norm(b)) out[key] = [norm(b), norm(a)];
  }
  return Object.keys(out).length ? out : null;
}

/** Short list for summaries: "A, B, C +4 more" */
export function listNames(names: string[], max = 3): string {
  return names.length <= max ? names.join(", ") : `${names.slice(0, max).join(", ")} +${names.length - max} more`;
}

/** Readable names for changed fields shown in the history. */
export const FIELD_LABELS: Record<string, string> = {
  customerName: "কাস্টমারের নাম",
  phone: "ফোন",
  email: "ইমেইল",
  cityName: "শহর",
  zoneName: "থানা/জোন",
  areaName: "এলাকা",
  address: "ঠিকানা",
  note: "কাস্টমার নোট",
  adminNote: "Admin নোট",
  status: "স্ট্যাটাস",
  deliveryFee: "ডেলিভারি চার্জ",
  discount: "ডিসকাউন্ট",
  total: "মোট টাকা",
  courier: "কুরিয়ার",
  trackingCode: "ট্র্যাকিং কোড",
  consignmentId: "Consignment ID",
  name: "নাম",
  slug: "লিংক (slug)",
  sku: "Product code",
  shortDescription: "ছোট বিবরণ",
  description: "বিবরণ",
  price: "দাম",
  salePrice: "অফার দাম",
  stock: "স্টক",
  inStock: "স্টকে আছে",
  isActive: "Website-এ দেখানো",
  isFeatured: "Featured",
  categoryId: "ক্যাটাগরি",
  sortOrder: "ক্রম",
  images: "ছবি",
  variants: "অপশন",
  deliveryFeeInsideDhaka: "ঢাকার ভেতরে ডেলিভারি চার্জ",
  deliveryFeeOutsideDhaka: "ঢাকার বাইরে ডেলিভারি চার্জ",
  deliveryTimeInside: "ডেলিভারি সময় (ঢাকা)",
  deliveryTimeOutside: "ডেলিভারি সময় (বাইরে)",
  metaPixelId: "Meta Pixel ID",
  gtmId: "GTM ID",
  announcement: "নোটিশ",
  contactEmail: "যোগাযোগের ইমেইল",
  facebookUrl: "Facebook লিংক",
  officeAddress: "অফিসের ঠিকানা",
};

export const fieldLabel = (key: string) => FIELD_LABELS[key] ?? key;
export const fieldList = (changed: Record<string, unknown>) => Object.keys(changed).map(fieldLabel).join(", ");
