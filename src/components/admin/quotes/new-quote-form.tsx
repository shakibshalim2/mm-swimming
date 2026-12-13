"use client";

import { useState } from "react";
import { Loader2, Plus, X } from "lucide-react";
import { saveQuotation } from "@/app/admin/actions/inquiries";
import { Button } from "@/components/ui/button";
import { QUOTE_SOURCE_LABEL, QUOTE_SOURCES } from "@/lib/quote-status";
import { cn } from "@/lib/utils";
import { useAdminLang, useT } from "../prefs";
import { Card, inputClass, labelClass } from "../ui";
import { useAction } from "../use-action";

const blank = { name: "", phone: "", email: "", company: "", service: "", location: "", message: "", source: "PHONE", amount: "", valid: "", link: "" };

/** For quotation requests that came by phone, WhatsApp or an office visit. */
export function NewQuoteForm({ services }: { services: string[] }) {
  const t = useT();
  const lang = useAdminLang();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState(blank);
  const { run, busy, pending } = useAction();
  const field = (key: keyof typeof blank, label: string, props: React.InputHTMLAttributes<HTMLInputElement> = {}) => (
    <div>
      <label className={labelClass} htmlFor={`nq-${key}`}>
        {label}
      </label>
      <input id={`nq-${key}`} className={inputClass} value={f[key]} onChange={(e) => setF({ ...f, [key]: e.target.value })} {...props} />
    </div>
  );

  if (!open)
    return (
      <Button className="mb-4" onClick={() => setOpen(true)}>
        <Plus /> {t("New quotation request", "নতুন কোটেশন অনুরোধ")}
      </Button>
    );
  return (
    <Card className="mb-5 p-4 md:p-5">
      <div className="mb-3 flex items-center justify-between">
        <h2 className="font-bold text-ocean-deep">{t("New quotation request", "নতুন কোটেশন অনুরোধ")}</h2>
        <button type="button" onClick={() => setOpen(false)} className="grid size-8 place-items-center rounded-lg hover:bg-muted" aria-label={t("Close", "বন্ধ")}>
          <X className="size-4" />
        </button>
      </div>
      <form
        className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3"
        onSubmit={(e) => {
          e.preventDefault();
          run(
            "add",
            () =>
              saveQuotation({
                id: null,
                name: f.name,
                phone: f.phone,
                email: f.email,
                company: f.company,
                service: f.service,
                location: f.location,
                message: f.message,
                source: f.source,
                quoteAmount: f.amount ? Math.max(0, Math.round(Number(f.amount)) || 0) : null,
                quoteValidUntil: f.valid,
                quoteLink: f.link,
              }),
            () => {
              setF(blank);
              setOpen(false);
            },
          );
        }}
      >
        {field("name", t("Contact person *", "যোগাযোগের ব্যক্তি *"), { required: true, maxLength: 100 })}
        {field("phone", t("Phone *", "ফোন *"), { required: true, type: "tel", inputMode: "tel", maxLength: 30, placeholder: "01XXXXXXXXX" })}
        {field("company", t("Company / organisation", "প্রতিষ্ঠান"), { maxLength: 150 })}
        {field("email", t("Email", "ইমেইল"), { type: "email", maxLength: 150 })}
        <div>
          <label className={labelClass} htmlFor="nq-service">
            {t("Kind of work", "কাজের ধরন")}
          </label>
          <input id="nq-service" list="nq-services" maxLength={100} className={inputClass} value={f.service} onChange={(e) => setF({ ...f, service: e.target.value })} />
          <datalist id="nq-services">
            {services.map((s) => (
              <option key={s} value={s} />
            ))}
          </datalist>
        </div>
        {field("location", t("District / site", "জেলা / সাইট"), { maxLength: 150 })}
        <div>
          <label className={labelClass} htmlFor="nq-source">
            {t("Came from", "কোথা থেকে এসেছে")}
          </label>
          <select id="nq-source" className={inputClass} value={f.source} onChange={(e) => setF({ ...f, source: e.target.value })}>
            {QUOTE_SOURCES.map((s) => (
              <option key={s} value={s}>
                {QUOTE_SOURCE_LABEL[s][lang]}
              </option>
            ))}
          </select>
        </div>
        {field("amount", t("Estimated price (৳, optional)", "আনুমানিক দাম (৳, ঐচ্ছিক)"), { type: "number", min: 0 })}
        {field("valid", t("Quote valid until (optional)", "কোটেশনের মেয়াদ (ঐচ্ছিক)"), { type: "date" })}
        <div className="sm:col-span-2 lg:col-span-3">
          <label className={labelClass} htmlFor="nq-message">
            {t("What do they need? (size, capacity, notes) *", "কী লাগবে? (মাপ, ক্ষমতা, নোট) *")}
          </label>
          <textarea id="nq-message" required rows={3} maxLength={3000} className={cn(inputClass, "h-auto py-2")} value={f.message} onChange={(e) => setF({ ...f, message: e.target.value })} />
        </div>
        <div className="sm:col-span-2 lg:col-span-3">
          <Button type="submit" disabled={pending}>
            {busy("add") ? <Loader2 className="animate-spin" /> : <Plus />} {t("Add request", "অনুরোধ যোগ করুন")}
          </Button>
        </div>
      </form>
    </Card>
  );
}
