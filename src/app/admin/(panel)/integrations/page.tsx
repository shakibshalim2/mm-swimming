import type { Metadata } from "next";
import { headers } from "next/headers";
import { AiSettingsCard } from "@/components/admin/ai-settings-card";
import { IntegrationsPanel } from "@/components/admin/integrations-panel";
import { PageHeader } from "@/components/admin/ui";
import { site } from "@/config/site";
import { AI_MODELS, getAiStatus } from "@/lib/ai/config";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { getIntegrationStatus } from "@/lib/integrations";
import { hasPermission } from "@/lib/permissions";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Integrations" };

export default async function IntegrationsPage() {
  const [admin, lang] = await Promise.all([requirePermissionPage("integrations"), getAdminLang()]);
  const t = makeT(lang);
  const [status, aiStatus] = await Promise.all([getIntegrationStatus(), getAiStatus()]);

  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? (host?.startsWith("localhost") ? "http" : "https");
  const origin = (process.env.NEXT_PUBLIC_SITE_URL || (host ? `${proto}://${host}` : site.url)).replace(/\/$/, "");

  return (
    <>
      <PageHeader
        title={t("Integrations", "ইন্টিগ্রেশন")}
        description={t("Enter API keys and tokens here. Every key is saved encrypted and never shown in full again.", "API key ও token এখানে বসান। সব key এনক্রিপ্ট করে (লক করে) সেভ হয়, পুরো key আর কোথাও দেখানো হয় না।")}
      />
      <IntegrationsPanel
        status={status}
        webhookUrl={`${origin}/api/steadfast/webhook`}
        canRemove={hasPermission(admin, "delete")}
      />
      <div className="mt-6">
        <AiSettingsCard status={aiStatus} models={AI_MODELS} canRemove={hasPermission(admin, "delete")} />
      </div>
    </>
  );
}
