"use client";

import { useState } from "react";
import { KeyRound, Loader2, Save, Send, Trash2, Wallet } from "lucide-react";
import { checkSmsBalance, removeSmsKey, saveSmsConfig, saveSmsTemplates, sendTestSms } from "@/app/admin/actions/sms";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "../confirm-button";
import { Card, inputClass, labelClass } from "../ui";
import { useAction } from "../use-action";

/** API key + sender ID + master switch, with test SMS and balance check. */
export function SmsSetup({ initial }: { initial: { maskedKey: string | null; senderId: string; enabled: boolean } }) {
  const [apiKey, setApiKey] = useState("");
  const [senderId, setSenderId] = useState(initial.senderId);
  const [enabled, setEnabled] = useState(initial.enabled);
  const [testPhone, setTestPhone] = useState("");
  const { run, pending, busy } = useAction();

  return (
    <Card className="p-4 md:p-5">
      <h2 className="flex items-center gap-2 font-bold text-ocean-deep">
        <KeyRound className="size-4 text-ocean" /> BulkSMSBD সংযোগ
      </h2>
      <p className="mt-1 mb-4 font-bangla text-sm text-muted-foreground">
        bulksmsbd.net-এ লগইন করে <strong>API key</strong> ও অনুমোদিত <strong>Sender ID</strong> কপি করে এখানে দিন। Key এনক্রিপ্ট করে রাখা হয়।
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
            <input id="sms-key" type="password" autoComplete="off" value={apiKey} onChange={(e) => setApiKey(e.target.value.trim())} placeholder={initial.maskedKey ? `সেভ করা আছে ${initial.maskedKey} — বদলাতে নতুনটি দিন` : "API key"} className={inputClass} />
          </div>
          <div>
            <label className={labelClass} htmlFor="sms-sender">Sender ID</label>
            <input id="sms-sender" maxLength={20} value={senderId} onChange={(e) => setSenderId(e.target.value)} placeholder="যেমন 8809617xxxxxx বা MMSwimming" className={inputClass} />
          </div>
        </div>
        <label className="flex cursor-pointer items-start gap-3">
          <Switch checked={enabled} onCheckedChange={setEnabled} className="mt-1" />
          <span>
            <span className="block font-semibold">SMS চালু</span>
            <span className="block font-bangla text-sm text-muted-foreground">বন্ধ থাকলে কোনো SMS যাবে না, কাস্টমার লগইনও বন্ধ থাকবে।</span>
          </span>
        </label>
        <div className="flex flex-wrap gap-2">
          <Button type="submit" disabled={pending}>
            {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} সেভ
          </Button>
          {initial.maskedKey && (
            <>
              <Button type="button" variant="outline" disabled={pending} onClick={() => run("bal", checkSmsBalance)}>
                {busy("bal") ? <Loader2 className="animate-spin" /> : <Wallet />} ব্যালেন্স দেখুন
              </Button>
              <ConfirmButton title="API key মুছবেন?" description="সব SMS ও কাস্টমার লগইন বন্ধ হয়ে যাবে।" onConfirm={() => run("rm", removeSmsKey)} disabled={pending}>
                <Trash2 /> Key মুছুন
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
            <label className={labelClass} htmlFor="sms-test">টেস্ট SMS পাঠান</label>
            <input id="sms-test" type="tel" inputMode="tel" maxLength={16} value={testPhone} onChange={(e) => setTestPhone(e.target.value)} placeholder="01XXXXXXXXX" className={inputClass} />
          </div>
          <Button type="submit" variant="outline" disabled={pending || !testPhone}>
            {busy("test") ? <Loader2 className="animate-spin" /> : <Send />} পাঠান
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
  const n = text.length <= one ? 1 : Math.ceil(text.length / many);
  return { n, unicode };
}

const SAMPLE = { name: "রহিম", order: "MM261125-1234", total: "2,450", link: "mmswimming.com/account", code: "482913" };
const fill = (t: string) => t.replace(/\{(\w+)\}/g, (m, k: string) => (k in SAMPLE ? SAMPLE[k as keyof typeof SAMPLE] : m));

type Templates = { orderEnabled: boolean; orderTemplate: string; deliveredEnabled: boolean; deliveredTemplate: string; otpTemplate: string };

function TemplateBox({
  id,
  title,
  hint,
  value,
  placeholder,
  onChange,
  toggle,
  vars,
}: {
  id: string;
  title: string;
  hint: string;
  value: string;
  placeholder: string;
  onChange: (v: string) => void;
  toggle?: { on: boolean; set: (v: boolean) => void };
  vars: string[];
}) {
  const text = value || placeholder;
  const { n, unicode } = smsParts(fill(text));
  return (
    <div className={cn("rounded-xl border p-4", toggle && !toggle.on && "bg-muted/40")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-ocean-deep">{title}</p>
          <p className="font-bangla text-xs text-muted-foreground">{hint}</p>
        </div>
        {toggle && <Switch checked={toggle.on} onCheckedChange={toggle.set} aria-label={`${title} চালু`} />}
      </div>
      <textarea id={id} rows={3} maxLength={480} value={value} placeholder={placeholder} onChange={(e) => onChange(e.target.value)} className={cn(inputClass, "mt-3 h-auto py-2 font-bangla")} aria-label={title} />
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {vars.map((v) => (
          <button key={v} type="button" onClick={() => onChange(`${value || placeholder} {${v}}`)} className="rounded-full bg-shallow px-2 py-0.5 font-mono text-xs text-ocean hover:bg-ocean hover:text-white">
            {`{${v}}`}
          </button>
        ))}
        <span className="ml-auto text-xs text-muted-foreground">
          {fill(text).length} অক্ষর · {n} SMS{unicode ? " (বাংলা)" : ""}
        </span>
      </div>
      <p className="mt-2 rounded-lg bg-white p-2 font-bangla text-xs text-foreground/80 ring-1 ring-border">
        <span className="font-semibold text-muted-foreground">উদাহরণ: </span>
        {fill(text)}
      </p>
    </div>
  );
}

/** The three message texts with on/off and a live preview. Empty box = default text. */
export function SmsTemplates({ initial, defaults }: { initial: Templates; defaults: { order: string; delivered: string; otp: string } }) {
  const [t, setT] = useState(initial);
  const { run, pending, busy } = useAction();
  return (
    <Card className="p-4 md:p-5">
      <h2 className="font-bold text-ocean-deep">মেসেজের লেখা</h2>
      <p className="mt-1 mb-4 font-bangla text-sm text-muted-foreground">
        বক্স খালি রাখলে ধূসর লেখা (ডিফল্ট) যাবে। বাংলা SMS-এ ৭০ অক্ষরে ১টি SMS ধরা হয়, তাই ছোট রাখলে খরচ কম।
      </p>
      <div className="grid gap-3 xl:grid-cols-3">
        <TemplateBox id="t-order" title="অর্ডার কনফার্মেশন" hint="অর্ডার দেওয়ার সাথে সাথে" value={t.orderTemplate} placeholder={defaults.order} onChange={(orderTemplate) => setT({ ...t, orderTemplate })} toggle={{ on: t.orderEnabled, set: (orderEnabled) => setT({ ...t, orderEnabled }) }} vars={["name", "order", "total", "link"]} />
        <TemplateBox id="t-delivered" title="ডেলিভারি + রিভিউ অনুরোধ" hint="Steadfast ডেলিভারড জানালে বা স্ট্যাটাস Delivered করলে" value={t.deliveredTemplate} placeholder={defaults.delivered} onChange={(deliveredTemplate) => setT({ ...t, deliveredTemplate })} toggle={{ on: t.deliveredEnabled, set: (deliveredEnabled) => setT({ ...t, deliveredEnabled }) }} vars={["name", "order", "total", "link"]} />
        <TemplateBox id="t-otp" title="লগইন কোড (OTP)" hint="কাস্টমার লগইন করতে চাইলে। {code} থাকতেই হবে।" value={t.otpTemplate} placeholder={defaults.otp} onChange={(otpTemplate) => setT({ ...t, otpTemplate })} vars={["code"]} />
      </div>
      <Button type="button" className="mt-4" disabled={pending} onClick={() => run("tpl", () => saveSmsTemplates(t))}>
        {busy("tpl") ? <Loader2 className="animate-spin" /> : <Save />} মেসেজ সেভ
      </Button>
    </Card>
  );
}
