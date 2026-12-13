import { connection } from "next/server";
import { withSettings } from "@/components/shop/faq/faq-section";
import { getSettings } from "@/lib/catalog";
import { getFaqGroups } from "@/lib/faqs";
import { ChatLauncher } from "./chat-launcher";

/** Help bubble on every shop page. It becomes the AI chat once a DeepSeek key is saved in Admin → Integrations. */
export async function ChatWidget() {
  await connection();
  const faqs = await withSettings(await getFaqGroups());
  const { aiChat, chatEnabled, chatGreeting, chatWhatsapp } = await getSettings();
  if (!chatEnabled) return null;
  return <ChatLauncher ai={aiChat} faqs={faqs} greeting={chatGreeting} whatsapp={chatWhatsapp} />;
}
