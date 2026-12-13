"use client";

import { useState } from "react";
import { PencilLine, Plus, Trash2 } from "lucide-react";
import { deleteCoupon, setCouponActive } from "@/app/admin/actions/coupons";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { blankCoupon, CouponForm, type CouponDraft } from "./coupon-form";
import { Card } from "./ui";
import { useAdminLang, useT } from "./prefs";
import { useAction } from "./use-action";

export type CouponRow = CouponDraft & { id: number; usedCount: number; state: "active" | "off" | "expired" | "upcoming" | "used-up" };

const STATE: Record<CouponRow["state"], { label: { en: string; bn: string }; cls: string }> = {
  active: { label: { en: "Active", bn: "চালু" }, cls: "bg-emerald-50 text-emerald-700" },
  off: { label: { en: "Off", bn: "বন্ধ" }, cls: "bg-slate-100 text-slate-600" },
  expired: { label: { en: "Expired", bn: "মেয়াদ শেষ" }, cls: "bg-rose-50 text-rose-700" },
  upcoming: { label: { en: "Not started", bn: "শুরু হয়নি" }, cls: "bg-sky-50 text-sky-700" },
  "used-up": { label: { en: "Limit reached", bn: "সীমা শেষ" }, cls: "bg-amber-50 text-amber-800" },
};

const tk = (v: string) => `৳${Number(v).toLocaleString("en-IN")}`;
const fmt = (d: string) => (d ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`)) : "");

/** Coupon list: phones get cards, large screens a table-like grid. */
export function CouponList({ rows, canDelete }: { rows: CouponRow[]; canDelete: boolean }) {
  const [draft, setDraft] = useState<CouponDraft | null>(null);
  const { run, pending } = useAction();
  const t = useT();
  const lang = useAdminLang();
  const cols = "lg:grid-cols-[1.2fr_1fr_1fr_0.8fr_1.4fr_0.9fr_auto]";

  return (
    <>
      {!draft && (
        <Button type="button" className="mb-4" onClick={() => setDraft(blankCoupon)}>
          <Plus /> {t("New coupon", "নতুন কুপন")}
        </Button>
      )}
      {draft && <CouponForm draft={draft} onChange={setDraft} onDone={() => setDraft(null)} />}
      <Card className="overflow-hidden">
        <div className={cn("hidden gap-3 border-b bg-muted/40 px-5 py-2.5 text-xs font-semibold text-muted-foreground lg:grid", cols)}>
          <span>{t("Code", "কোড")}</span>
          <span>{t("Discount", "ছাড়")}</span>
          <span>{t("Min. order", "সর্বনিম্ন অর্ডার")}</span>
          <span>{t("Used", "ব্যবহার")}</span>
          <span>{t("Valid", "মেয়াদ")}</span>
          <span>{t("Status", "অবস্থা")}</span>
          <span />
        </div>
        {rows.length === 0 ? (
          <p className="p-10 text-center font-bangla text-muted-foreground">{t("No coupons yet. Make one with “New coupon”.", "এখনো কোনো কুপন নেই। “নতুন কুপন” দিয়ে বানান।")}</p>
        ) : (
          <ul className="divide-y">
            {rows.map((c) => (
              <li key={c.id} className={cn("grid grid-cols-2 items-center gap-x-3 gap-y-1.5 px-4 py-3 text-sm lg:px-5", cols)}>
                <span className="font-mono font-bold text-ocean-deep">{c.code}</span>
                <span className="text-right font-semibold lg:text-left">
                  {c.type === "PERCENT" ? `${c.value}%` : tk(c.value)}
                  {c.type === "PERCENT" && c.maxDiscount && <span className="block text-xs font-normal text-muted-foreground">{t("max", "সর্বোচ্চ")} {tk(c.maxDiscount)}</span>}
                </span>
                <span className="text-muted-foreground lg:text-foreground">{Number(c.minOrder) ? `${tk(c.minOrder)}+` : t("Any", "যেকোনো")}</span>
                <span className="text-right lg:text-left">
                  {c.usedCount}
                  {c.usageLimit ? ` / ${c.usageLimit}` : ""} {t("times", "বার")}
                </span>
                <span className="col-span-2 text-xs text-muted-foreground lg:col-span-1">
                  {c.startsAt || c.endsAt ? `${fmt(c.startsAt) || t("now", "এখন")} – ${fmt(c.endsAt) || t("open", "চলবে")}` : t("Always", "সবসময়")}
                </span>
                <span>
                  <span className={cn("rounded-full px-2 py-0.5 text-xs font-semibold", STATE[c.state].cls)}>{STATE[c.state].label[lang]}</span>
                </span>
                <span className="flex items-center justify-end gap-2">
                  <Switch checked={c.isActive} disabled={pending} onCheckedChange={(isActive) => run(`t${c.id}`, () => setCouponActive({ id: c.id, isActive }))} aria-label={t(`${c.code} on/off`, `${c.code} চালু/বন্ধ`)} />
                  <button type="button" onClick={() => setDraft(c)} className="grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100" aria-label={t("Edit", "এডিট")}>
                    <PencilLine className="size-4" />
                  </button>
                  {canDelete && (
                    <ConfirmButton title={t(`Delete coupon ${c.code}?`, `কুপন ${c.code} ডিলিট করবেন?`)} description={t("Old orders keep the coupon name.", "আগের অর্ডারে কুপনের নাম থেকে যাবে।")} onConfirm={() => run(`d${c.id}`, () => deleteCoupon(c.id))} disabled={pending}>
                      <Trash2 />
                    </ConfirmButton>
                  )}
                </span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </>
  );
}
