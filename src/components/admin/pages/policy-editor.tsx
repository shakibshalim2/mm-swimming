"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { Eye, Loader2, PencilLine, RotateCcw, Save } from "lucide-react";
import { resetPolicyPage, savePolicyPage } from "@/app/admin/actions/pages";
import { RichText } from "@/components/shop/rich-text";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "../confirm-button";
import { Card, inputClass, labelClass } from "../ui";
import { useT } from "../prefs";
import { useAction } from "../use-action";

type Value = { slug: string; title: string; content: string; enabled: boolean };

const HELP = [
  ["## শিরোনাম", "A new section heading", "নতুন অংশের শিরোনাম"],
  ["- লেখা", "Bullet list", "বুলেট লিস্ট"],
  ["**লেখা**", "Bold text", "বোল্ড লেখা"],
  ["{phone}", "Phone number", "ফোন নম্বর"],
  ["{inside} / {outside}", "Delivery charge inside / outside Dhaka", "ঢাকার ভিতরে / বাইরে ডেলিভারি চার্জ"],
] as const;

/** Edit one policy page: title, on/off and the text (simple formatting), with a live preview. */
export function PolicyEditor({ initial, isDefault }: { initial: Value; isDefault: boolean }) {
  const router = useRouter();
  const [v, setV] = useState(initial);
  const [tab, setTab] = useState<"edit" | "preview">("edit");
  const { run, pending, busy } = useAction();
  const t = useT();
  const dirty = JSON.stringify(v) !== JSON.stringify(initial);

  return (
    <form
      className="grid gap-6 xl:grid-cols-[1fr_340px]"
      onSubmit={(e) => {
        e.preventDefault();
        run("save", () => savePolicyPage(v), () => router.refresh());
      }}
    >
      <Card className="overflow-hidden">
        <div className="space-y-4 border-b p-4 md:p-5">
          <div>
            <label className={labelClass} htmlFor="page-title">{t("Page title", "পেজের শিরোনাম")}</label>
            <input id="page-title" value={v.title} onChange={(e) => setV({ ...v, title: e.target.value })} maxLength={120} className={inputClass} />
          </div>
          <div className="inline-flex rounded-lg bg-muted p-1 text-sm font-semibold" role="tablist">
            {(
              [
                ["edit", t("Write", "লিখুন"), PencilLine],
                ["preview", t("Preview", "প্রিভিউ"), Eye],
              ] as const
            ).map(([id, label, Icon]) => (
              <button
                key={id}
                type="button"
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={cn("inline-flex items-center gap-1.5 rounded-md px-3 py-1.5", tab === id ? "bg-card text-ocean shadow-sm" : "text-muted-foreground")}
              >
                <Icon className="size-4" /> {label}
              </button>
            ))}
          </div>
        </div>
        {tab === "edit" ? (
          <textarea
            aria-label={t("Page text", "পেজের লেখা")}
            value={v.content}
            onChange={(e) => setV({ ...v, content: e.target.value })}
            className="block min-h-[60vh] w-full resize-y bg-transparent p-4 font-bangla text-base leading-relaxed outline-none md:p-5"
          />
        ) : (
          <div className="min-h-[60vh] p-4 md:p-6">
            <RichText text={v.content} />
          </div>
        )}
      </Card>

      <div className="space-y-4 xl:sticky xl:top-6 xl:self-start">
        <Card className="space-y-4 p-4">
          <label className="flex cursor-pointer items-center justify-between gap-3">
            <span>
              <span className="block font-semibold">{t("Show on website", "ওয়েবসাইটে দেখাও")}</span>
              <span className="block text-sm text-muted-foreground">{t("Off hides the page and its footer link", "বন্ধ করলে পেজ ও ফুটারের লিংক লুকাবে")}</span>
            </span>
            <Switch checked={v.enabled} onCheckedChange={(enabled) => setV({ ...v, enabled })} />
          </label>
          <Button type="submit" disabled={pending || !dirty} className="h-11 w-full text-base">
            {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ করুন")}
          </Button>
          {!isDefault && (
            <ConfirmButton
              title={t("Go back to the default text?", "আগের লেখায় ফেরত যাবেন?")}
              description={t("Your text is deleted and the website shows the default text again.", "আপনার লেখা মুছে গিয়ে ওয়েবসাইটের শুরুর (default) লেখা দেখাবে।")}
              confirmLabel={t("Go back", "ফেরত যান")}
              variant="outline"
              size="default"
              disabled={pending}
              onConfirm={() => run("reset", () => resetPolicyPage(v.slug), () => router.refresh())}
            >
              <RotateCcw /> {t("Back to default text", "Default লেখায় ফেরত")}
            </ConfirmButton>
          )}
        </Card>
        <Card className="p-4">
          <p className="mb-2 font-semibold">{t("How to format", "কীভাবে লিখবেন")}</p>
          <dl className="space-y-2 text-sm">
            {HELP.map(([code, en, bn]) => (
              <div key={code} className="flex items-baseline justify-between gap-3">
                <dt>
                  <code className="rounded bg-muted px-1.5 py-0.5 text-[0.8rem]">{code}</code>
                </dt>
                <dd className="text-right font-bangla text-muted-foreground">{t(en, bn)}</dd>
              </div>
            ))}
          </dl>
        </Card>
      </div>
    </form>
  );
}
