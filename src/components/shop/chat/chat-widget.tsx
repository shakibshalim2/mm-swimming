import { connection } from "next/server";
import { getSettings } from "@/lib/catalog";
import { ChatLauncher } from "./chat-launcher";

/** AI chat bubble. Appears automatically once a DeepSeek key is saved in Admin → Integrations. */
export async function ChatWidget() {
  await connection();
  const { aiChat } = await getSettings();
  return aiChat ? <ChatLauncher /> : null;
}
