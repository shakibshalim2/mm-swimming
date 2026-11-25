import type { Metadata } from "next";
import { CouponList, type CouponRow } from "@/components/admin/coupon-list";
import { PageHeader } from "@/components/admin/ui";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "Coupons" };

/** yyyy-mm-dd of the Bangladesh day containing `d`. */
const dhakaDay = (d: Date | null) => (d ? new Date(d.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10) : "");

export default async function CouponsPage() {
  const admin = await requirePermissionPage("products");
  const coupons = await prisma.coupon.findMany({ orderBy: [{ isActive: "desc" }, { createdAt: "desc" }] });
  const now = new Date();

  const rows: CouponRow[] = coupons.map((c) => ({
    id: c.id,
    code: c.code,
    type: c.type === "FIXED" ? "FIXED" : "PERCENT",
    value: String(c.value),
    minOrder: String(c.minOrder),
    maxDiscount: c.maxDiscount ? String(c.maxDiscount) : "",
    usageLimit: c.usageLimit ? String(c.usageLimit) : "",
    startsAt: dhakaDay(c.startsAt),
    endsAt: dhakaDay(c.endsAt),
    isActive: c.isActive,
    note: c.note ?? "",
    usedCount: c.usedCount,
    state: !c.isActive
      ? "off"
      : c.endsAt && c.endsAt < now
        ? "expired"
        : c.startsAt && c.startsAt > now
          ? "upcoming"
          : c.usageLimit !== null && c.usedCount >= c.usageLimit
            ? "used-up"
            : "active",
  }));

  return (
    <>
      <PageHeader title="Coupons" description="ডিসকাউন্ট কোড। কাস্টমার checkout-এ কোড দিলে প্রোডাক্টের দাম থেকে ছাড় পাবে (ডেলিভারি চার্জে নয়)।" />
      <CouponList rows={rows} canDelete={hasPermission(admin, "delete")} />
    </>
  );
}
