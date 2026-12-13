"use client";

import { useState } from "react";
import { KeyRound, Loader2, Save, Send, Trash2, Wallet } from "lucide-react";
import { checkSmsBalance, removeSmsKey, saveSmsConfig, saveSmsTemplates, sendTestSms } from "@/app/admin/actions/sms";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "../confirm-button";
import { useT } from "../prefs";
import { Card, inputClass, labelClass } from "../ui";
import { useAction } from "../use-action";

/** API key + sender ID + master switch, with test SMS and balance check. */
export function SmsSetup({ initial }: { initial: { maskedKey: string | null; senderId: string; enabled: boolean } }) {
  const [apiKey, setApiKey] = useState("");
  const [senderId, setSenderId] = useState(initial.senderId);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [testPhone, setTestPhone] = useState("");
  const { run, pending, busy } = useAction();
  const t = useT();

  return (
    <Card className="p-4 md:p-5">
      <h2 className="flex items-center gap-2 font-bold text-ocean-deep">
        <KeyRound className="size-4 text-ocean" /> {t("BulkSMSBD connection", "BulkSMSBD সংযোগ")}
      </h2>
      <p className="mt-1 mb-4 font-bangla text-sm text-muted-foreground">
        {t("Log in at bulksmsbd.net, copy the API key and your approved Sender ID and paste them here. The key is stored encrypted.", "bulksmsbd.net-এ লগইন করে API key ও অনুমোদিত Sender ID কপি করে এখানে দিন। Key এনক্রিপ্ট করে রাখা হয়।")}
      </p>
      <form
        className="space-y-4"
        onSubmit={(e) => {
          e.preventDefault();
          run("save", () => saveSmsConfig({ apiKey, senderId, enabled }), () => setApiKey(""));
        }}
      >
        <div className="grid gap-3 sm:grid-cols-2">
          <div>
            <label className={labelClass} htmlFor="sms-key">API key</label>
            <input id="sms-key" type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value.trim())} placeholder={initial.maskedKey ? t(`Saved ${initial.maskedKey}: type a new one to change it`, `সেভ করা আছে ${initial.maskedKey}: বদলাতে নতুনটি দিন`) : "API key"} className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="sms-sender">Sender ID</label>
            <input id="sms-sender" maxLength={20} value={senderId} onChange={(e) => setSenderId(e.target.value)} placeholder={t("e.g. 8809617xxxxxx or MMSwimming", "যেমন 8809617xxxxxx বা MMSwimming")} className={inputClass} />
          </div>
        </div>
        <label className="flex cursor-pointer items-start gap-3">
          <Switch checked={enabled} onCheckedChange={setEnabled} className="mt-1" />
          <span>
            <span className="block font-semibold">{t("SMS on", "SMS চালু")}</span>
            <span className="block font-bangla text-sm text-muted-foreground">{t("When off, no SMS goes out and customer login is off too.", "বন্ধ থাকলে কোনো SMS যাবে না, কাস্টমার লগইনও বন্ধ থাকবে।")}</span>
          </span>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ")}
          </Button>
          {initial.maskedKey && (
            <>
              <Button type="button" variant="outline" disabled={pending} onClick={() => run("bal", checkSmsBalance)}>
                {busy("bal") ? <Loader2 className="animate-spin" /> : <Wallet />} {t("Check balance", "ব্যালেন্স দেখুন")}
              </Button>
              <ConfirmButton title={t("Remove the API key?", "API key মুছবেন?")} description={t("All SMS and customer login will stop.", "সব SMS ও কাস্টমার লগইন বন্ধ হয়ে যাবে।")} onConfirm={() => run("rm", removeSmsKey)} disabled={pending}>
                <Trash2 /> {t("Remove key", "Key মুছুন")}
              </ConfirmButton>
            </>
          )}
        </div>
      </form>
      {initial.maskedKey && (
        <form
          className="mt-5 flex flex-col gap-2 border-t pt-4 sm:flex-row sm:items-end"
          onSubmit={(e) => {
            e.preventDefault();
            run("test", () => sendTestSms({ phone: testPhone }));
          }}
        >
          <div className="flex-1">
            <label className={labelClass} htmlFor="sms-test">{t("Send a test SMS", "টেস্ট SMS পাঠান")}</label>
            <input id="sms-test" type="tel" inputMode="tel" maxLength={16} value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="01XXXXXXXXX" className={inputClass} />
          </div>
          <Button type="submit" variant="outline" disabled={pending || !testPhone}>
            {busy("test") ? <Loader2 className="animate-spin" /> : <Send />} {t("Send", "পাঠান")}
          </Button>
        </form>
      )}
    </Card>
  );
}

/** Bangla text goes as Unicode SMS: 70 letters for one SMS, 67 per part after that. English: 160 / 153. */
function smsParts(text: string) {
  const unicode = /[^\x00-\x7F]/.test(text);
  const [one, many] = unicode ? [70, 67] : [160, 153];
  return text.length <= one ? 1 : Math.ceil(text.length / many);
}

type Templates = { orderEnabled: boolean; orderTemplate: string; deliveredEnabled: boolean; deliveredTemplate: string; otpTemplate: string };

/** The customer login code text. Order step messages have their own cards. Empty box = default text. */
export function OtpTemplate({ initial, defaultText }: { initial: Templates; defaultText: string }) {
  const t = useT();
  const [v, setV] = useState(initial);
  const { run, pending, busy } = useAction();
  const text = (v.otpTemplate || defaultText).replace(/\{code\}/g, "482913");
  return (
    <Card className="p-4 md:p-5">
      <h2 className="font-bold text-ocean-deep">{t("Login code (OTP)", "লগইন কোড (OTP)")}</h2>
      <p className="mt-1 mb-3 font-bangla text-sm text-muted-foreground">
        {t("Sent when a customer logs in to their account. {code} must stay in the text.", "কাস্টমার অ্যাকাউন্টে লগইন করতে চাইলে যায়। লেখায় {code} থাকতেই হবে।")}
      </p>
      <textarea
        rows={2}
        maxLength={480}
        value={v.otpTemplate}
        placeholder={defaultText}
        onChange={(e) => setV({ ...v, otpTemplate: e.target.value })}
        aria-label={t("Login code text", "লগইন কোডের লেখা")}
        className={cn(inputClass, "h-auto py-2 font-bangla")}
      />
      <p className="mt-2 rounded-lg bg-card p-2 font-bangla text-xs text-foreground/80 ring-1 ring-border">
        <span className="font-semibold text-muted-foreground">{t("Customer sees", "কাস্টমার দেখবেন")}: </span>
        {text}
      </p>
      <div className="mt-2 flex items-center justify-between gap-2">
        <span className="text-xs text-muted-foreground">{t(`${text.length} letters · ${smsParts(text)} SMS`, `${text.length} অক্ষর · ${smsParts(text)} SMS`)}</span>
        <Button type="button" size="sm" disabled={pending} onClick={() => run("tpl", () => saveSmsTemplates(v))}>
          {busy("tpl") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ")}
        </Button>
      </div>
    </Card>
  );
}
