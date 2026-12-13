import type { Metadata } from "next";
import { TeamManager } from "@/components/admin/team-manager";
import { PageHeader } from "@/components/admin/ui";
import { requireOwnerPage } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Team" };

export default async function TeamPage() {
  const [me, lang] = await Promise.all([requireOwnerPage(), getAdminLang()]);
  const t = makeT(lang);
  const users = await prisma.adminUser.findMany({
    orderBy: [{ role: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      email: true,
      role: true,
      permissions: true,
      isActive: true,
      lastLoginAt: true,
      createdAt: true,
      _count: { select: { activities: true } },
    },
  });
  return (
    <>
      <PageHeader title={t("Team", "টিম")} description={t("Give others in the office their own login and choose which sections each can see", "অফিসের অন্যদের আলাদা login দিন এবং কে কোন সেকশন দেখতে পারবে তা ঠিক করুন")} />
      <TeamManager
        meId={me.id}
        users={users.map((u) => ({
          id: u.id,
          name: u.name,
          email: u.email,
          role: u.role,
          permissions: u.permissions,
          isActive: u.isActive,
          lastLoginAt: u.lastLoginAt?.toISOString() ?? null,
          createdAt: u.createdAt.toISOString(),
          activityCount: u._count.activities,
        }))}
      />
    </>
  );
}
