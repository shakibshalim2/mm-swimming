import type { Metadata } from "next";
import { CheckoutPaymentForm, PasswordForm, SettingsForm } from "@/components/admin/settings-forms";
import { SocialLinksForm } from "@/components/admin/social-links-form";
import { PageHeader } from "@/components/admin/ui";
import { parseSocialLinks } from "@/config/social";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { hasPermission } from "@/lib/permissions";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const [admin, lang] = await Promise.all([requireAdmin(), getAdminLang()]);
  const t = makeT(lang);

  // Everyone can change their own password; website settings need the Settings access
  if (!hasPermission(admin, "settings")) {
    return (
      <>
        <PageHeader title={t("Settings", "সেটিংস")} description={t("Change your own password", "নিজের password পরিবর্তন করুন")} />
        <div className="max-w-xl">
          <PasswordForm />
        </div>
      </>
    );
  }

  const s = await prisma.siteSetting.findUnique({ where: { id: 1 } });
  return (
    <>
      <PageHeader title={t("Settings", "সেটিংস")} description={t("Delivery, website info, checkout payment, social links and your password", "ডেলিভারি, ওয়েবসাইটের তথ্য, পেমেন্ট, সোশ্যাল লিংক ও পাসওয়ার্ড")} />
      <div className="grid gap-6 xl:grid-cols-[1.4fr_1fr]">
        <SettingsForm
          initial={{
            deliveryFeeInsideDhaka: s?.deliveryFeeInsideDhaka ?? 80,
            deliveryFeeOutsideDhaka: s?.deliveryFeeOutsideDhaka ?? 150,
            deliveryTimeInside: s?.deliveryTimeInside ?? "",
            deliveryTimeOutside: s?.deliveryTimeOutside ?? "",
            metaPixelId: s?.metaPixelId ?? "",
            gtmId: s?.gtmId ?? "",
            announcement: s?.announcement ?? "",
            contactEmail: s?.contactEmail ?? "",
            facebookUrl: s?.facebookUrl ?? "",
            officeAddress: s?.officeAddress ?? "",
            legalName: s?.legalName ?? "",
            tradeLicense: s?.tradeLicense ?? "",
            tinNumber: s?.tinNumber ?? "",
            binNumber: s?.binNumber ?? "",
            hotline: s?.hotline ?? "",
          }}
        />
        <div className="space-y-6">
          <CheckoutPaymentForm initial={{ bkashEnabled: s?.bkashEnabled ?? false, bkashNumber: s?.bkashNumber ?? "" }} />
          <SocialLinksForm initial={parseSocialLinks(s?.socialLinks, s?.facebookUrl)} />
          <PasswordForm />
        </div>
      </div>
    </>
  );
}
