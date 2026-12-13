"use client";

import { useState } from "react";
import { KeyRound, Loader2, Save, Trash2, Zap } from "lucide-react";
import { removeMetaAds, saveMetaAds, testMetaAds } from "@/app/admin/actions/ads";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "../confirm-button";
import { useAdminLang, useT } from "../prefs";
import { Card, inputClass, labelClass } from "../ui";
import { useAction } from "../use-action";

type Props = { connected: boolean; maskedToken: string | null; accountId: string; usdToBdt: number | null; canRemove: boolean };

const STEPS = {
  bn: [
    "business.facebook.com → Settings → Users → System users এ যান (না থাকলে একটি বানান, Admin হিসেবে)।",
    "Add assets দিয়ে আপনার Ad account যোগ করুন (View performance যথেষ্ট)।",
    "Generate new token চাপুন, permission-এ ads_read টিক দিন, মেয়াদ Never বাছুন। token কপি করুন।",
    "Ads Manager-এর উপরে বা URL-এর act= এর পরের সংখ্যাটি Ad Account ID।",
  ],
  en: [
    "Go to business.facebook.com → Settings → Users → System users (create one as Admin if there is none).",
    "Use Add assets to add your ad account (View performance is enough).",
    "Press Generate new token, tick ads_read, choose Never for expiry and copy the token.",
    "The Ad Account ID is the number after act= in the Ads Manager address bar.",
  ],
};

/** Connect the Meta ad account: token (stored encrypted), account id and the dollar rate. */
export function AdsSetup({ connected, maskedToken, accountId, usdToBdt, canRemove }: Props) {
  const [v, setV] = useState({ token: "", accountId, rate: usdToBdt ? String(usdToBdt) : "" });
  const { run, pending, busy } = useAction();
  const t = useT();
  const lang = useAdminLang();

  return (
    <Card className={cn("p-4 md:p-5", !connected && "ring-2 ring-ocean/20")}>
      <h2 className="flex items-center gap-2 font-bold text-ocean-deep">
        <KeyRound className="size-5 text-ocean" /> {connected ? t("Meta Ads connection", "Meta Ads সংযোগ") : t("Connect Meta Ads", "Meta Ads সংযোগ করুন")}
      </h2>
      {!connected && (
        <ol className="mt-3 list-decimal space-y-1.5 pl-5 font-bangla text-sm leading-relaxed text-foreground/80">
          {STEPS[lang].map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
      )}
      <form
        className="mt-4 grid gap-3 md:grid-cols-[2fr_1fr_1fr]"
        onSubmit={(e) => {
          e.preventDefault();
          run("save", () => saveMetaAds({ token: v.token, accountId: v.accountId, usdToBdt: v.rate ? Number(v.rate) : null }), () =>
            setV((x) => ({ ...x, token: "" })),
          );
        }}
      >
        <div>
          <label className={labelClass} htmlFor="ads-token">
            Access token {maskedToken && <span className="font-mono text-muted-foreground">({t("saved", "সেভ করা")}: {maskedToken})</span>}
          </label>
          <input
            id="ads-token"
            type="password"
            autoComplete="off"
            spellCheck={false}
            value={v.token}
            onChange={(e) => setV({ ...v, token: e.target.value.trim() })}
            placeholder={maskedToken ? t("A new token replaces the old one", "নতুন token দিলে পুরোনোটা বদলাবে") : "EAA…"}
            className={cn(inputClass, "font-mono")}
          />
        </div>
        <div>
          <label className={labelClass} htmlFor="ads-account">Ad Account ID</label>
          <input id="ads-account" inputMode="numeric" value={v.accountId} onChange={(e) => setV({ ...v, accountId: e.target.value.trim() })} placeholder="act_1234567890" className={inputClass} />
        </div>
        <div>
          <label className={labelClass} htmlFor="ads-rate">{t("Dollar rate (৳ / $)", "ডলার রেট (৳ / $)")}</label>
          <input id="ads-rate" type="number" step="0.01" min={0} value={v.rate} onChange={(e) => setV({ ...v, rate: e.target.value })} placeholder={t("e.g. 124", "যেমন 124")} className={inputClass} />
        </div>
        <div className="flex flex-wrap gap-2 md:col-span-3">
          <Button type="submit" disabled={pending}>
            {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save and check", "সেভ ও সংযোগ যাচাই")}
          </Button>
          {connected && (
            <Button type="button" variant="outline" disabled={pending} onClick={() => run("test", testMetaAds)}>
              {busy("test") ? <Loader2 className="animate-spin" /> : <Zap />} Test
            </Button>
          )}
          {connected && canRemove && (
            <ConfirmButton title={t("Remove the Meta Ads connection?", "Meta Ads সংযোগ মুছবেন?")} description={t("The token is deleted and the report stops.", "Token মুছে যাবে, রিপোর্ট আর দেখাবে না।")} onConfirm={() => run("remove", removeMetaAds)} disabled={pending} variant="outline">
              <Trash2 /> Remove
            </ConfirmButton>
          )}
        </div>
      </form>
      <p className="mt-3 font-bangla text-xs text-muted-foreground">
        {t(
          "The token is stored encrypted and never shown. It only reads ad numbers (ads_read); it never changes an ad.",
          "Token এনক্রিপ্ট করে রাখা হয়, কোথাও দেখানো হয় না। শুধু বিজ্ঞাপনের হিসাব পড়া হয় (ads_read), কোনো বিজ্ঞাপন বদলানো হয় না।",
        )}
      </p>
    </Card>
  );
}
