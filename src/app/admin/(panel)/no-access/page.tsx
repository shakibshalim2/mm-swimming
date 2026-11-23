import type { Metadata } from "next";
import Link from "next/link";
import { ShieldOff } from "lucide-react";
import { Card } from "@/components/admin/ui";
import { requireAdmin } from "@/lib/auth";

export const metadata: Metadata = { title: "No access" };

/** For sub-admins who have no section assigned yet. */
export default async function NoAccessPage() {
  await requireAdmin();
  return (
    <Card className="mx-auto mt-10 max-w-lg p-10 text-center">
      <ShieldOff className="mx-auto size-12 text-muted-foreground" />
      <h1 className="mt-4 text-xl font-bold text-ocean-deep">কোনো সেকশনের access নেই</h1>
      <p className="mt-2 font-bangla text-sm text-muted-foreground">
        আপনার account-এ এখনো কোনো সেকশনের অনুমতি দেওয়া হয়নি। Main admin-এর সাথে যোগাযোগ করুন।
      </p>
      <Link href="/admin/settings" className="mt-4 inline-block text-sm font-semibold text-ocean hover:underline">
        Password পরিবর্তন করুন
      </Link>
    </Card>
  );
}
