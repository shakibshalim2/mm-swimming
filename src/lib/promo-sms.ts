import "server-only";
import { prisma } from "@/lib/db";

export const PROMO_AUDIENCES = ["ALL", "DELIVERED", "RECENT"] as const;
export type PromoAudience = (typeof PROMO_AUDIENCES)[number];

/** Phone numbers (with a name) for an offer SMS. Cancelled-only buyers are left out of "everyone". */
export async function audienceOf(audience: PromoAudience): Promise<{ phone: string; name: string }[]> {
  const where =
    audience === "DELIVERED"
      ? { status: "DELIVERED" as const }
      : audience === "RECENT"
        ? { createdAt: { gte: new Date(Date.now() - 90 * 86_400_000) }, status: { not: "CANCELLED" as const } }
        : { status: { not: "CANCELLED" as const } };
  const rows = await prisma.order.findMany({ where, distinct: ["phone"], orderBy: { createdAt: "desc" }, select: { phone: true, customerName: true }, take: 5000 });
  return rows.map((r) => ({ phone: r.phone, name: r.customerName.trim().split(/\s+/)[0] || r.customerName }));
}
