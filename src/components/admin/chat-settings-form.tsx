"use client";

import { useState } from "react";
import Link from "next/link";
import { Bot, Loader2, MessageCircle, Save } from "lucide-react";
import { saveChatSettings } from "@/app/admin/actions/chat";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { useT } from "./prefs";
import { Card, inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

type Value = { chatEnabled: boolean; chatGreeting: string; chatWhatsapp: string; chatExtraInfo: string };

/** The help / chat bubble in the corner of the website. */
export function ChatSettingsForm({ initial, aiLive }: { initial: Value; aiLive: boolean }) {
  const t = useT();
  const [v, setV] = useState(initial);
  const { run, busy, pending } = useAction();
  return (
    <form
      className="grid gap-5 xl:grid-cols-[1.3fr_1fr]"
      onSubmit={(e) => {
        e.preventDefault();
        run("save", () => saveChatSettings(v));
      }}
    >
      <Card className="space-y-4 p-4 md:p-5">
        <label className="flex cursor-pointer items-start gap-3">
          <Switch checked={v.chatEnabled} onCheckedChange={(chatEnabled) => setV({ ...v, chatEnabled })} className="mt-1" />
          <span>
            <span className="block font-semibold">{t("Show the chat bubble on the website", "ওয়েবসাইটে চ্যাট বাটন দেখাও")}</span>
            <span className="block font-bangla text-sm text-muted-foreground">
              {t("Off hides the round button in the corner of every page.", "বন্ধ করলে প্রতিটি পাতার কোণের গোল বাটনটি লুকিয়ে যাবে।")}
            </span>
          </span>
        </label>
        <div>
          <label className={labelClass} htmlFor="chat-greeting">
            {t("Welcome line", "স্বাগত লেখা")}
          </label>
          <input
            id="chat-greeting"
            maxLength={200}
            className={inputClass}
            placeholder="আসসালামু আলাইকুম! প্রোডাক্ট, দাম, অর্ডার বা পুল সার্ভিস নিয়ে যেকোনো প্রশ্ন করুন।"
            value={v.chatGreeting}
            onChange={(e) => setV({ ...v, chatGreeting: e.target.value })}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="chat-wa">
            {t("WhatsApp number for the chat", "চ্যাটের WhatsApp নম্বর")}
          </label>
          <input id="chat-wa" type="tel" inputMode="tel" maxLength={20} className={inputClass} placeholder="01XXXXXXXXX" value={v.chatWhatsapp} onChange={(e) => setV({ ...v, chatWhatsapp: e.target.value })} />
          <p className="mt-1 font-bangla text-xs text-muted-foreground">{t("Empty = the shop's main number.", "খালি রাখলে দোকানের মূল নম্বর।")}</p>
        </div>
        <div>
          <label className={labelClass} htmlFor="chat-extra">
            {t("Extra facts for the AI assistant", "AI সহকারীর জন্য বাড়তি তথ্য")}
          </label>
          <textarea
            id="chat-extra"
            rows={7}
            maxLength={3000}
            className={cn(inputClass, "h-auto py-2 font-bangla")}
            placeholder={t(
              "e.g. Office hours 10am–7pm, Saturday–Thursday. Pool installation includes 1 year service. Site visit in Dhaka is free.",
              "যেমন: অফিস সময় সকাল ১০টা–সন্ধ্যা ৭টা, শনি–বৃহস্পতি। পুল ইনস্টলেশনে ১ বছর সার্ভিস। ঢাকায় সাইট ভিজিট ফ্রি।",
            )}
            value={v.chatExtraInfo}
            onChange={(e) => setV({ ...v, chatExtraInfo: e.target.value })}
          />
          <p className="mt-1 font-bangla text-xs text-muted-foreground">
            {t(
              "The AI already reads products, prices, stock, FAQs, delivery charges and the address by itself. Write here only what is nowhere else.",
              "AI প্রোডাক্ট, দাম, স্টক, FAQ, ডেলিভারি চার্জ আর ঠিকানা নিজেই পড়ে নেয়। এখানে শুধু সেই তথ্য লিখুন যা অন্য কোথাও নেই।",
            )}{" "}
            {v.chatExtraInfo.length}/3000
          </p>
        </div>
        <Button type="submit" disabled={pending}>
          {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ")}
        </Button>
      </Card>
      <Card className="h-fit space-y-3 p-4 md:p-5">
        <h2 className="flex items-center gap-2 font-bold text-ocean-deep">
          {aiLive ? <Bot className="size-5 text-ocean" /> : <MessageCircle className="size-5 text-ocean" />}
          {aiLive ? t("AI chat is on", "AI চ্যাট চালু আছে") : t("Help mode (no AI)", "হেল্প মোড (AI ছাড়া)")}
        </h2>
        <p className="font-bangla text-sm text-muted-foreground">
          {aiLive
            ? t("Customers chat with the AI assistant; WhatsApp is shown below every answer.", "কাস্টমার AI সহকারীর সাথে কথা বলেন; প্রতিটি উত্তরের নিচে WhatsApp থাকে।")
            : t("Without an AI key the bubble shows your FAQs with WhatsApp and call buttons.", "AI key না থাকলে বাটনটি আপনার FAQ, WhatsApp ও কল বাটন দেখায়।")}
        </p>
        <Link href="/admin/integrations" className="inline-flex text-sm font-semibold text-ocean hover:underline">
          {t("AI key and on/off: Integrations →", "AI key ও চালু/বন্ধ: Integrations →")}
        </Link>
        <Link href="/admin/faq" className="block text-sm font-semibold text-ocean hover:underline">
          {t("Edit the FAQs →", "প্রশ্নোত্তর বদলান →")}
        </Link>
      </Card>
    </form>
  );
}
