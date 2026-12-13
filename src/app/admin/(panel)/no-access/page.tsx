import type { Metadata } from "next";
import Link from "next/link";
import { ShieldOff } from "lucide-react";
import { Card } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requireAdmin } from "@/lib/auth";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "No access" };

/** For sub-admins who have no section assigned yet. */
export default async function NoAccessPage() {
  const [, lang] = await Promise.all([requireAdmin(), getAdminLang()]);
  const t = makeT(lang);
  return (
    <Card className="mx-auto mt-10 max-w-lg p-10 text-center">
      <ShieldOff className="mx-auto size-12 text-muted-foreground" />
      <h1 className="mt-4 text-xl font-bold text-ocean-deep">{t("No section access", "কোনো সেকশনের access নেই")}</h1>
      <p className="mt-2 font-bangla text-sm text-muted-foreground">
        {t("Your account has not been given any section yet. Please contact the main admin.", "আপনার account-এ এখনো কোনো সেকশনের অনুমতি দেওয়া হয়নি। মূল অ্যাডমিনের সাথে যোগাযোগ করুন।")}
      </p>
      <Link href="/admin/settings" className="mt-4 inline-block text-sm font-semibold text-ocean hover:underline">
        {t("Change password", "পাসওয়ার্ড পরিবর্তন করুন")}
      </Link>
    </Card>
  );
}
