"use client";

import { useState } from "react";
import { ChevronDown, FileText, Loader2, MessageCircle, Phone, Save } from "lucide-react";
import { saveInquiryNote, saveQuotation, setInquiryStatus } from "@/app/admin/actions/inquiries";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { QUOTE_SOURCE_LABEL, QUOTE_STATUS_META, QUOTE_STATUSES, type QuoteStatus } from "@/lib/quote-status";
import { cn } from "@/lib/utils";
import { useAdminLang, useT } from "../prefs";
import { Card, Pill, inputClass, labelClass } from "../ui";
import { useAction } from "../use-action";

export type QuoteRow = {
  id: number;
  name: string;
  phone: string;
  email: string;
  company: string;
  service: string;
  location: string;
  message: string;
  status: QuoteStatus;
  source: string;
  adminNote: string;
  quoteAmount: number | null;
  quoteValidUntil: string;
  quoteLink: string;
  createdAt: string;
  expired: boolean;
};

const wa = (phone: string, text?: string) => `https://wa.me/88${phone.replace(/\D/g, "").replace(/^88/, "")}${text ? `?text=${encodeURIComponent(text)}` : ""}`;

/** One quotation request: contact, what they need, status, the quote and a ready WhatsApp message. */
export function QuoteCard({ q, selected, onToggle, company }: { q: QuoteRow; selected: boolean; onToggle: () => void; company: string }) {
  const t = useT();
  const lang = useAdminLang();
  const { run, busy, pending } = useAction();
  const [open, setOpen] = useState(false);
  const [note, setNote] = useState(q.adminNote);
  const [f, setF] = useState({ amount: q.quoteAmount ? String(q.quoteAmount) : "", valid: q.quoteValidUntil, link: q.quoteLink, company: q.company });
  const meta = QUOTE_STATUS_META[q.status];

  const proforma = [
    `আসসালামু আলাইকুম ${q.name},`,
    `${company} থেকে আপনার ${q.service || "প্রজেক্ট"}-এর কোটেশন:`,
    q.quoteAmount ? `মোট: ${formatPrice(q.quoteAmount)}` : "",
    q.quoteValidUntil ? `মেয়াদ: ${q.quoteValidUntil} পর্যন্ত` : "",
    q.quoteLink ? `বিস্তারিত: ${q.quoteLink}` : "",
    "কোনো প্রশ্ন থাকলে জানাবেন। ধন্যবাদ।",
  ]
    .filter(Boolean)
    .join("\n");

  return (
    <Card className={cn("p-4", selected && "border-ocean bg-secondary/40")}>
      <div className="flex items-start gap-3">
        <input type="checkbox" checked={selected} onChange={onToggle} aria-label={t(`Select ${q.name}`, `${q.name} বাছুন`)} className="mt-1 size-4 accent-[var(--ocean)]" />
        <div className="min-w-0 flex-1 space-y-2">
          <div className="flex flex-wrap items-center gap-2">
            <p className="font-bold text-ocean-deep">{q.name}</p>
            {q.company && <span className="text-sm text-muted-foreground">· {q.company}</span>}
            <Pill tone={meta.tone}>{meta.label[lang]}</Pill>
            {q.service && <Pill tone="blue">{q.service}</Pill>}
            <span className="ml-auto text-xs text-muted-foreground">
              {q.createdAt} · {QUOTE_SOURCE_LABEL[q.source]?.[lang] ?? q.source}
            </span>
          </div>
          <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
            <a href={`tel:${q.phone}`} className="inline-flex items-center gap-1 font-semibold text-ocean hover:underline">
              <Phone className="size-3.5" /> {q.phone}
            </a>
            <a href={wa(q.phone)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
              <MessageCircle className="size-3.5" /> WhatsApp
            </a>
            {q.email && (
              <a href={`mailto:${q.email}`} className="text-muted-foreground hover:underline">
                {q.email}
              </a>
            )}
            {q.location && <span className="text-muted-foreground">📍 {q.location}</span>}
          </p>
          <p className="rounded-md bg-muted/60 p-3 font-bangla text-sm whitespace-pre-line">{q.message}</p>

          {q.quoteAmount !== null && (
            <p className={cn("flex flex-wrap items-center gap-2 rounded-lg p-2.5 text-sm ring-1", q.expired ? "bg-amber-50 ring-amber-200" : "bg-emerald-50 ring-emerald-200")}>
              <span className="font-bold">{formatPrice(q.quoteAmount)}</span>
              {q.quoteValidUntil && <span className="text-xs">{q.expired ? t(`expired ${q.quoteValidUntil}`, `মেয়াদ শেষ ${q.quoteValidUntil}`) : t(`valid until ${q.quoteValidUntil}`, `${q.quoteValidUntil} পর্যন্ত`)}</span>}
              {q.quoteLink && (
                <a href={q.quoteLink} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 text-xs font-semibold text-ocean hover:underline">
                  <FileText className="size-3.5" /> PDF
                </a>
              )}
            </p>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={q.status}
              disabled={pending}
              onChange={(e) => run("st", () => setInquiryStatus([q.id], e.target.value))}
              aria-label={t("Status", "অবস্থা")}
              className={cn(inputClass, "h-8 w-auto text-xs")}
            >
              {QUOTE_STATUSES.map((s) => (
                <option key={s} value={s}>
                  {QUOTE_STATUS_META[s].label[lang]}
                </option>
              ))}
            </select>
            <Button size="sm" variant="outline" className="h-8" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
              <ChevronDown className={cn("transition-transform", open && "rotate-180")} /> {t("Quote details", "কোটেশনের তথ্য")}
            </Button>
            {(q.quoteAmount !== null || q.quoteLink) && (
              <a href={wa(q.phone, proforma)} target="_blank" rel="noopener noreferrer" className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-emerald-600 px-2.5 text-xs font-semibold text-white hover:bg-emerald-700">
                <MessageCircle className="size-3.5" /> {t("WhatsApp pro-forma", "WhatsApp-এ কোটেশন")}
              </a>
            )}
            {busy("st") && <Loader2 className="size-4 animate-spin text-muted-foreground" />}
          </div>

          {open && (
            <form
              className="grid gap-3 rounded-xl bg-muted/40 p-3 sm:grid-cols-2"
              onSubmit={(e) => {
                e.preventDefault();
                run("q", () =>
                  saveQuotation({
                    id: q.id,
                    name: q.name,
                    phone: q.phone,
                    email: q.email,
                    company: f.company,
                    service: q.service,
                    location: q.location,
                    message: q.message,
                    source: q.source,
                    quoteAmount: f.amount ? Math.max(0, Math.round(Number(f.amount)) || 0) : null,
                    quoteValidUntil: f.valid,
                    quoteLink: f.link,
                  }),
                );
              }}
            >
              <div>
                <label className={labelClass} htmlFor={`qa-${q.id}`}>
                  {t("Quoted price (৳)", "কোটেশনের দাম (৳)")}
                </label>
                <input id={`qa-${q.id}`} type="number" min={0} className={inputClass} value={f.amount} onChange={(e) => setF({ ...f, amount: e.target.value })} />
              </div>
              <div>
                <label className={labelClass} htmlFor={`qv-${q.id}`}>
                  {t("Valid until", "কোটেশনের মেয়াদ")}
                </label>
                <input id={`qv-${q.id}`} type="date" className={inputClass} value={f.valid} onChange={(e) => setF({ ...f, valid: e.target.value })} />
              </div>
              <div>
                <label className={labelClass} htmlFor={`qc-${q.id}`}>
                  {t("Company / organisation", "প্রতিষ্ঠান")}
                </label>
                <input id={`qc-${q.id}`} maxLength={150} className={inputClass} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} />
              </div>
              <div>
                <label className={labelClass} htmlFor={`ql-${q.id}`}>
                  {t("Quotation PDF link", "কোটেশন PDF লিংক")}
                </label>
                <input id={`ql-${q.id}`} type="url" maxLength={500} placeholder="https://drive.google.com/…" className={inputClass} value={f.link} onChange={(e) => setF({ ...f, link: e.target.value })} />
              </div>
              <div className="flex items-end sm:col-span-2">
                <Button type="submit" size="sm" disabled={pending}>
                  {busy("q") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save quote", "কোটেশন সেভ")}
                </Button>
              </div>
            </form>
          )}

          <div className="flex flex-wrap items-center gap-2">
            <input
              value={note}
              maxLength={1000}
              onChange={(e) => setNote(e.target.value)}
              placeholder={t("Admin note (e.g. called, site visit on Saturday)", "অ্যাডমিন নোট (যেমন: কল করা হয়েছে, সাইট ভিজিট শনিবার)")}
              aria-label={t("Admin note", "অ্যাডমিন নোট")}
              className={cn(inputClass, "h-8 min-w-48 flex-1 text-xs")}
            />
            {note !== q.adminNote && (
              <Button size="sm" variant="outline" className="h-8" disabled={pending} onClick={() => run("note", () => saveInquiryNote(q.id, note))}>
                {busy("note") && <Loader2 className="animate-spin" />} {t("Save note", "নোট সেভ")}
              </Button>
            )}
          </div>
        </div>
      </div>
    </Card>
  );
}
