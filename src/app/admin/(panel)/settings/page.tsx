import type { Metadata } from "next";
import { PasswordForm, SettingsForm } from "@/components/admin/settings-forms";
import { PageHeader } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const admin = await requireAdmin();

  // Everyone can change their own password; website settings need the Settings access
  if (!hasPermission(admin, "settings")) {
    return (
      <>
        <PageHeader title="Settings" description="নিজের password পরিবর্তন করুন" />
        <div className="max-w-xl">
          <PasswordForm />
        </div>
      </>
    );
  }

  const s = await prisma.siteSetting.findUnique({ where: { id: 1 } });
  return (
    <>
      <PageHeader title="Settings" />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <SettingsForm
          initial={{
            deliveryFeeInsideDhaka: s?.deliveryFeeInsideDhaka ?? 80,
            deliveryFeeOutsideDhaka: s?.deliveryFeeOutsideDhaka ?? 150,
            metaPixelId: s?.metaPixelId ?? "",
            gtmId: s?.gtmId ?? "",
            announcement: s?.announcement ?? "",
            contactEmail: s?.contactEmail ?? "",
            facebookUrl: s?.facebookUrl ?? "",
            officeAddress: s?.officeAddress ?? "",
          }}
        />
        <div className="space-y-6">
          <PasswordForm />
        </div>
      </div>
    </>
  );
}
