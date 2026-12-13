"use client";

import { useState } from "react";
import { Loader2, Save, Share2 } from "lucide-react";
import { saveSocialLinks } from "@/app/admin/actions/settings";
import { SocialIcon } from "@/components/shop/social-icons";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { SOCIAL_PLATFORMS, type SocialLink } from "@/config/social";
import { cn } from "@/lib/utils";
import { Card, inputClass } from "./ui";
import { useT } from "./prefs";
import { useAction } from "./use-action";

/** Admin → Settings: a link and an on/off switch for each social network. */
export function SocialLinksForm({ initial }: { initial: SocialLink[] }) {
  const [list, setList] = useState<SocialLink[]>(
    SOCIAL_PLATFORMS.map((p) => initial.find((l) => l.platform === p.id) ?? { platform: p.id, url: "", enabled: false }),
  );
  const { run, pending, busy } = useAction();
  const t = useT();
  const set = (i: number, patch: Partial<SocialLink>) => setList((l) => l.map((x, k) => (k === i ? { ...x, ...patch } : x)));

  return (
    <Card className="p-4 md:p-5">
      <h2 className="flex items-center gap-2 font-bold text-ocean-deep">
        <Share2 className="size-5 text-ocean" /> {t("Social media", "সোশ্যাল মিডিয়া")}
      </h2>
      <p className="mt-1 mb-4 font-bangla text-sm text-muted-foreground">
        {t("Add a link and switch it on to show the icon in the website footer and Contact page. Off keeps it hidden.", "লিংক দিয়ে সুইচ চালু করলে আইকনটি ওয়েবসাইটের ফুটার ও Contact পেজে দেখাবে। বন্ধ রাখলে লুকানো থাকবে।")}
      </p>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          run("save", () => saveSocialLinks(list));
        }}
      >
        <ul className="divide-y">
          {list.map((l, i) => {
            const p = SOCIAL_PLATFORMS[i];
            return (
              <li key={p.id} className="grid grid-cols-[auto_1fr_auto] items-center gap-3 py-3">
                <span className={cn("grid size-10 place-items-center rounded-xl", l.enabled ? "bg-shallow text-ocean" : "bg-muted text-muted-foreground")}>
                  <SocialIcon platform={p.id} className="size-5" />
                </span>
                <div className="min-w-0">
                  <label htmlFor={`social-${p.id}`} className="mb-1 block text-sm font-semibold">
                    {p.label}
                  </label>
                  <input
                    id={`social-${p.id}`}
                    type="url"
                    inputMode="url"
                    placeholder={p.example}
                    value={l.url}
                    maxLength={300}
                    onChange={(e) => set(i, { url: e.target.value.trim(), enabled: e.target.value.trim() ? l.enabled || !l.url : false })}
                    className={inputClass}
                  />
                </div>
                <Switch
                  checked={l.enabled}
                  disabled={!l.url}
                  onCheckedChange={(enabled) => set(i, { enabled })}
                  aria-label={t(`Show ${p.label} on the website`, `${p.label} ওয়েবসাইটে দেখাও`)}
                  className="mt-6"
                />
              </li>
            );
          })}
        </ul>
        <Button type="submit" disabled={pending} className="mt-3">
          {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ")}
        </Button>
      </form>
    </Card>
  );
}
