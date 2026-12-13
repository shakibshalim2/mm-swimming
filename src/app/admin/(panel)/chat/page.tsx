import type { Metadata } from "next";
import { ChatSettingsForm } from "@/components/admin/chat-settings-form";
import { PageHeader } from "@/components/admin/ui";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { requirePermissionPage } from "@/lib/auth";
import { prisma } from "@/lib/db";

// Reads the login session on every request, so navigations here are not instant
export const instant = false;

export const metadata: Metadata = { title: "Website chat" };

export default async function ChatSettingsPage() {
  const [, lang] = await Promise.all([requirePermissionPage("settings"), getAdminLang()]);
  const t = makeT(lang);
  const s = await prisma.siteSetting.findUnique({
    where: { id: 1 },
    select: { chatEnabled: true, chatGreeting: true, chatWhatsapp: true, chatExtraInfo: true, aiEnabled: true, deepseekApiKeyEnc: true },
  });
  return (
    <>
      <PageHeader title={t("Website chat & AI", "ওয়েবসাইট চ্যাট ও AI")} description={t("The help bubble in the corner of the website.", "ওয়েবসাইটের কোণার সাহায্য/চ্যাট বাটন।")} />
      <ChatSettingsForm
        aiLive={!!s?.aiEnabled && !!s?.deepseekApiKeyEnc}
        initial={{
          chatEnabled: s?.chatEnabled ?? true,
          chatGreeting: s?.chatGreeting ?? "",
          chatWhatsapp: s?.chatWhatsapp ? s.chatWhatsapp.replace(/^88/, "") : "",
          chatExtraInfo: s?.chatExtraInfo ?? "",
        }}
      />
    </>
  );
}
