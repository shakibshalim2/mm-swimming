import type { Metadata } from "next";
import { PromoSms } from "@/components/admin/promo-sms";
import { CouponList, type CouponRow } from "@/components/admin/coupon-list";
import { PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { formatDateTime } from "@/lib/format";
import { getSmsSettings, smsReady } from "@/lib/sms";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Coupons" };

/** yyyy-mm-dd of the Bangladesh day containing `d`. */
const dhakaDay = (d: Date | null) => (d ? new Date(d.getTime() + 6 * 60 * 60 * 1000).toISOString().slice(0, 10) : "");

export default async function CouponsPage() {
  const [admin, lang] = await Promise.all([requirePermissionPage("products"), getAdminLang()]);
  const t = makeT(lang);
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
      <PageHeader
        title={t("Coupons", "কুপন")}
        description={t("Discount codes. A customer who enters a code at checkout gets money off the products (not the delivery charge).", "ডিসকাউন্ট কোড। কাস্টমার checkout-এ কোড দিলে প্রোডাক্টের দাম থেকে ছাড় পাবে (ডেলিভারি চার্জে নয়)।")}
      />
      <CouponList rows={rows} canDelete={hasPermission(admin, "delete")} />
      {hasPermission(admin, "sms") && (
        <PromoSms
          smsReady={smsReady(await getSmsSettings())}
          coupons={rows.filter((r) => r.state === "active").map((r) => r.code)}
          past={(await prisma.promoSms.findMany({ orderBy: { id: "desc" }, take: 10 })).map((p) => ({
            id: p.id,
            when: formatDateTime(p.createdAt),
            audience: p.audience,
            total: p.total,
            sent: p.sent,
            failed: p.failed,
            coupon: p.couponCode,
            message: p.message,
          }))}
        />
      )}
    </>
  );
}
