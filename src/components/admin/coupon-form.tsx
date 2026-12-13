"use client";

import { Loader2, Save, X } from "lucide-react";
import { saveCoupon } from "@/app/admin/actions/coupons";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { Card, inputClass, labelClass } from "./ui";
import { useT } from "./prefs";
import { useAction } from "./use-action";

export type CouponDraft = {
  id: number | null;
  code: string;
  type: "PERCENT" | "FIXED";
  value: string;
  minOrder: string;
  maxDiscount: string;
  usageLimit: string;
  startsAt: string;
  endsAt: string;
  isActive: boolean;
  note: string;
};

export const blankCoupon: CouponDraft = { id: null, code: "", type: "PERCENT", value: "", minOrder: "0", maxDiscount: "", usageLimit: "", startsAt: "", endsAt: "", isActive: true, note: "" };

const intOrNull = (v: string) => (v.trim() === "" ? null : Math.round(Number(v)) || null);

/** Create / edit one coupon. */
export function CouponForm({ draft, onChange, onDone }: { draft: CouponDraft; onChange: (d: CouponDraft) => void; onDone: () => void }) {
  const { run, pending, busy } = useAction();
  const t = useT();
  const set = (patch: Partial<CouponDraft>) => onChange({ ...draft, ...patch });
  const field = (key: keyof CouponDraft, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className={labelClass} htmlFor={`c-${key}`}>{label}</label>
      <input id={`c-${key}`} value={String(draft[key])} onChange={(e) => set({ [key]: e.target.value } as Partial<CouponDraft>)} className={inputClass} {...props} />
    </div>
  );

  return (
    <Card className="mb-4 p-4 md:p-5">
      <div className="mb-3 flex items-center justify-between">
        <p className="font-bold text-ocean-deep">{draft.id ? t(`Edit coupon: ${draft.code}`, `কুপন এডিট: ${draft.code}`) : t("New coupon", "নতুন কুপন")}</p>
        <button type="button" onClick={onDone} className="grid size-8 place-items-center rounded-lg hover:bg-muted" aria-label={t("Close", "বন্ধ")}>
          <X className="size-4" />
        </button>
      </div>
      <form
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            "save",
            () =>
              saveCoupon({
                id: draft.id,
                code: draft.code,
                type: draft.type,
                value: Math.round(Number(draft.value)) || 0,
                minOrder: Math.max(0, Math.round(Number(draft.minOrder)) || 0),
                maxDiscount: intOrNull(draft.maxDiscount),
                usageLimit: intOrNull(draft.usageLimit),
                startsAt: draft.startsAt,
                endsAt: draft.endsAt,
                isActive: draft.isActive,
                note: draft.note,
              }),
            onDone,
          );
        }}
      >
        {field("code", t("Coupon code", "কুপন কোড"), { maxLength: 30, placeholder: t("e.g. SUMMER10", "যেমন SUMMER10"), className: cn(inputClass, "font-mono uppercase") })}
        <div>
          <label className={labelClass} htmlFor="c-type">{t("Discount type", "ছাড়ের ধরন")}</label>
          <select id="c-type" value={draft.type} onChange={(e) => set({ type: e.target.value as CouponDraft["type"] })} className={inputClass}>
            <option value="PERCENT">{t("Percent (%)", "শতকরা (%)")}</option>
            <option value="FIXED">{t("Fixed amount (৳)", "নির্দিষ্ট টাকা (৳)")}</option>
          </select>
        </div>
        {field("value", draft.type === "PERCENT" ? t("Discount (%)", "ছাড় (%)") : t("Discount (৳)", "ছাড় (৳)"), { type: "number", min: 1, max: draft.type === "PERCENT" ? 90 : undefined })}
        {draft.type === "PERCENT"
          ? field("maxDiscount", t("Max discount ৳ (optional)", "সর্বোচ্চ ছাড় ৳ (ঐচ্ছিক)"), { type: "number", min: 1, placeholder: t("No limit", "সীমা নেই") })
          : <div className="hidden lg:block" />}
        {field("minOrder", t("Minimum order (৳)", "সর্বনিম্ন অর্ডার (৳)"), { type: "number", min: 0 })}
        {field("usageLimit", t("Total uses (optional)", "মোট কতবার ব্যবহার (ঐচ্ছিক)"), { type: "number", min: 1, placeholder: t("No limit", "সীমা নেই") })}
        {field("startsAt", t("Starts (optional)", "শুরু (ঐচ্ছিক)"), { type: "date" })}
        {field("endsAt", t("Ends (optional)", "শেষ (ঐচ্ছিক)"), { type: "date" })}
        <div className="sm:col-span-2 lg:col-span-3">{field("note", t("Note (admins only)", "নোট (শুধু অ্যাডমিন দেখবেন)"), { maxLength: 200 })}</div>
        <label className="flex items-center gap-2 self-end pb-2 text-sm font-semibold">
          <Switch checked={draft.isActive} onCheckedChange={(isActive) => set({ isActive })} /> {t("Active", "চালু")}
        </label>
        <div className="sm:col-span-2 lg:col-span-4">
          <Button type="submit" disabled={pending}>
            {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
