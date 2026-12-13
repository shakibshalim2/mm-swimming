"use client";

import { useState } from "react";
import { Loader2, Save } from "lucide-react";
import { saveMessageTemplate } from "@/app/admin/actions/order-messages";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { MESSAGE_PLACEHOLDERS, ORDER_MESSAGE_INFO, renderMessage, SAMPLE_MESSAGE_VALUES, smsParts, type OrderMessageEvent } from "@/lib/order-messages/config";
import { cn } from "@/lib/utils";
import { useAdminLang, useT } from "../prefs";
import { Card, inputClass } from "../ui";
import { useAction } from "../use-action";

type Template = { event: OrderMessageEvent; enabled: boolean; body: string };

function TemplateCard({ initial }: { initial: Template }) {
  const t = useT();
  const lang = useAdminLang();
  const [v, setV] = useState(initial);
  const { run, busy, pending } = useAction();
  const info = ORDER_MESSAGE_INFO[v.event];
  const preview = renderMessage(v.body, SAMPLE_MESSAGE_VALUES);
  const parts = smsParts(preview);
  const dirty = v.enabled !== initial.enabled || v.body !== initial.body;
  return (
    <div className={cn("rounded-xl border p-4", !v.enabled && "bg-muted/40")}>
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="font-semibold text-ocean-deep">{info.label[lang]}</p>
          <p className="font-bangla text-xs text-muted-foreground">{info.when[lang]}</p>
        </div>
        <Switch checked={v.enabled} onCheckedChange={(enabled) => setV({ ...v, enabled })} aria-label={t(`${info.label.en} on/off`, `${info.label.bn} চালু/বন্ধ`)} />
      </div>
      <textarea
        rows={3}
        maxLength={600}
        value={v.body}
        onChange={(e) => setV({ ...v, body: e.target.value })}
        aria-label={info.label[lang]}
        className={cn(inputClass, "mt-3 h-auto py-2 font-bangla")}
      />
      <div className="mt-2 flex flex-wrap items-center gap-1.5">
        {MESSAGE_PLACEHOLDERS.map((p) => (
          <button
            key={p.key}
            type="button"
            title={p.label[lang]}
            onClick={() => setV({ ...v, body: `${v.body} {${p.key}}`.trimStart() })}
            className="rounded-full bg-shallow px-2 py-0.5 font-mono text-xs text-ocean hover:bg-ocean hover:text-white"
          >
            {`{${p.key}}`}
          </button>
        ))}
      </div>
      <p className="mt-3 rounded-lg bg-card p-2.5 font-bangla text-xs whitespace-pre-line text-foreground/85 ring-1 ring-border">
        <span className="font-semibold text-muted-foreground">{t("Customer sees", "কাস্টমার দেখবেন")}: </span>
        {preview}
      </p>
      <div className="mt-2 flex flex-wrap items-center justify-between gap-2">
        <span className={cn("text-xs", parts > 1 ? "font-semibold text-amber-700" : "text-muted-foreground")}>
          {t(`${preview.length} letters · ${parts} SMS`, `${preview.length} অক্ষর · ${parts} SMS`)}
        </span>
        <Button type="button" size="sm" disabled={pending || !dirty} onClick={() => run("save", () => saveMessageTemplate(v))}>
          {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ")}
        </Button>
      </div>
    </div>
  );
}

/** One card per order step: on/off, text with placeholders, and what the customer will see. */
export function OrderTemplates({ templates }: { templates: Template[] }) {
  const t = useT();
  return (
    <Card className="p-4 md:p-5">
      <h2 className="font-bold text-ocean-deep">{t("Order step messages", "অর্ডারের প্রতিটি ধাপের মেসেজ")}</h2>
      <p className="mt-1 mb-4 font-bangla text-sm text-muted-foreground">
        {t(
          "Each step sends its SMS once per order, by itself. Lines with a value the order doesn't have yet (e.g. no tracking code) are left out.",
          "প্রতিটি ধাপে অর্ডারপ্রতি একবার নিজে থেকে SMS যায়। যে লাইনের তথ্য এখনো নেই (যেমন ট্র্যাকিং কোড), সেই লাইন বাদ যায়।",
        )}
      </p>
      <div className="grid gap-3 lg:grid-cols-2 2xl:grid-cols-3">
        {templates.map((tpl) => (
          <TemplateCard key={tpl.event} initial={tpl} />
        ))}
      </div>
    </Card>
  );
}
