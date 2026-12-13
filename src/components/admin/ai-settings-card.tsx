"use client";

import { useState, useTransition } from "react";
import { Bot, CheckCircle2, CircleAlert, Loader2, Save, Trash2, Zap } from "lucide-react";
import { toast } from "sonner";
import { removeAiKey, saveAiSettings, testAi } from "@/app/admin/actions/ai";
import type { ActionResult } from "@/app/admin/actions/orders";
import { Button } from "@/components/ui/button";
import type { AiStatus } from "@/lib/ai/config";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { showResult } from "./orders-table";
import { useT } from "./prefs";
import { Card, inputClass, labelClass } from "./ui";

type Props = { status: AiStatus; models: readonly { id: string; label: string }[]; canRemove: boolean };

/** Admin → Integrations: DeepSeek key for the website's AI chat assistant. */
export function AiSettingsCard({ status, models, canRemove }: Props) {
  const [apiKey, setApiKey] = useState("");
  const [model, setModel] = useState(status.model);
  const [enabled, setEnabled] = useState(status.enabled);
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<string | null>(null);
  const t = useT();

  const run = (name: string, fn: () => Promise<ActionResult>, after?: () => void) => {
    setRunning(name);
    startTransition(async () => {
      try {
        const r = await fn();
        showResult(r);
        if (r.ok) after?.();
      } catch {
        toast.error(t("Something went wrong. Please try again.", "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।"));
      } finally {
        setRunning(null);
      }
    });
  };
  const spin = (name: string, icon: React.ReactNode) => (pending && running === name ? <Loader2 className="animate-spin" /> : icon);
  const live = status.ready && status.enabled;

  return (
    <Card className="p-4 md:p-5">
      <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
        <h2 className="flex items-center gap-2 font-bold text-ocean-deep">
          <Bot className="size-5 text-ocean" /> AI Chat Assistant (DeepSeek)
        </h2>
        <p className={cn("flex items-center gap-2 text-sm font-semibold", live ? "text-emerald-700" : "text-amber-700")}>
          {live ? <CheckCircle2 className="size-4" /> : <CircleAlert className="size-4" />}
          {live ? t("Live on the website", "ওয়েবসাইটে চালু") : status.ready ? t("Switched off", "বন্ধ করা আছে") : t("Not set", "সেট করা নেই")}
        </p>
      </div>
      <p className="mb-4 text-sm text-muted-foreground">
        {t(
          "Create a key at platform.deepseek.com → API keys and paste it here. Once saved, the chat button appears on the website; the AI answers from your products, prices and delivery charges.",
          "platform.deepseek.com → API keys থেকে key তৈরি করে এখানে বসান। key সেভ করলেই ওয়েবসাইটে chat বাটন চলে আসবে। AI আপনার প্রোডাক্ট লিস্ট, দাম ও ডেলিভারি চার্জ দেখে নিজে থেকে উত্তর দেবে।",
        )}
      </p>
      {status.unreadable && (
        <p className="mb-3 rounded-md border border-amber-200 bg-amber-50 p-2.5 text-sm text-amber-900">{t("The saved key cannot be read. Please enter it again.", "আগের key পড়া যাচ্ছে না, আবার বসান।")}</p>
      )}
      <form
        className="space-y-3"
        onSubmit={(e) => {
          e.preventDefault();
          run("save", () => saveAiSettings({ apiKey, model, enabled }), () => setApiKey(""));
        }}
      >
        <div>
          <label className={labelClass} htmlFor="ai-key">
            API Key {status.apiKey && <span className="font-mono normal-case text-muted-foreground">({t("saved", "সেভ করা")}: {status.apiKey})</span>}
          </label>
          <input
            id="ai-key"
            type="password"
            autoComplete="off"
            spellCheck={false}
            maxLength={200}
            value={apiKey}
            onChange={(e) => setApiKey(e.target.value.trim())}
            placeholder={status.apiKey ? t("A new key replaces the old one", "নতুন key দিলে পুরোনোটা বদলে যাবে") : "sk-..."}
            className={cn(inputClass, "font-mono")}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="ai-model">Model</label>
          <select id="ai-model" value={model} onChange={(e) => setModel(e.target.value)} className={inputClass}>
            {models.map((m) => (
              <option key={m.id} value={m.id}>{m.label}</option>
            ))}
          </select>
        </div>
        <label className="flex cursor-pointer items-center gap-2.5 text-sm font-semibold">
          <input type="checkbox" checked={enabled} onChange={(e) => setEnabled(e.target.checked)} className="size-4 accent-ocean" />
          {t("Show the AI chat on the website", "ওয়েবসাইটে AI chat দেখাও")}
        </label>
        <div className="flex flex-wrap gap-2 pt-1">
          <Button type="submit" disabled={pending}>
            {spin("save", <Save />)} {t("Save", "সেভ")}
          </Button>
          <Button type="button" variant="outline" disabled={pending || !status.ready} onClick={() => run("test", testAi)}>
            {spin("test", <Zap />)} Test
          </Button>
          {canRemove && status.apiKey && (
            <ConfirmButton
              title={t("Remove the DeepSeek key?", "DeepSeek key মুছে ফেলবেন?")}
              description={t("The AI chat button disappears from the website.", "মুছে ফেললে ওয়েবসাইট থেকে AI chat বাটন সরে যাবে।")}
              onConfirm={() => run("remove", removeAiKey)}
              disabled={pending}
              variant="outline"
            >
              <Trash2 /> {t("Remove", "মুছুন")}
            </ConfirmButton>
          )}
        </div>
      </form>
    </Card>
  );
}
