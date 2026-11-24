"use client";

import { useState, useTransition } from "react";
import { CheckCircle2, Loader2, Send } from "lucide-react";
import { submitInquiry } from "@/app/(shop)/contact/actions";
import { Button } from "@/components/ui/button";
import { normalizeBdPhone } from "@/lib/format";
import { track } from "@/lib/tracking";
import { cn } from "@/lib/utils";

const fieldClass =
  "w-full rounded-md border border-input bg-white px-3 text-base outline-none transition sm:text-sm focus:border-ring focus:ring-3 focus:ring-ring/20 aria-invalid:border-destructive";

const empty = { name: "", phone: "", email: "", service: "", location: "", message: "", website: "" };

export function ContactForm({ services }: { services: { value: string; label: string }[] }) {
  const [form, setForm] = useState(empty);
  const [errors, setErrors] = useState<Partial<Record<keyof typeof empty, string>>>({});
  const [serverError, setServerError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);
  const [pending, startTransition] = useTransition();

  const set = (key: keyof typeof empty, value: string) => {
    setForm((f) => ({ ...f, [key]: value }));
    setErrors((e) => ({ ...e, [key]: undefined }));
  };

  const validate = () => {
    const e: typeof errors = {};
    const name = form.name.trim();
    if (name.length < 2 || !/\p{L}/u.test(name)) e.name = "নাম লিখুন";
    if (!normalizeBdPhone(form.phone)) e.phone = "সঠিক মোবাইল নম্বর দিন (01XXXXXXXXX)";
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) e.email = "সঠিক ইমেইল দিন";
    if (form.message.trim().length < 10) e.message = "আপনার প্রয়োজন সম্পর্কে একটু বিস্তারিত লিখুন (কমপক্ষে ১০ অক্ষর)";
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const submit = (event: React.FormEvent) => {
    event.preventDefault();
    setServerError(null);
    if (!validate()) return;
    startTransition(async () => {
      try {
        const result = await submitInquiry(form);
        if (!result.ok) {
          setServerError(result.error);
          return;
        }
        track("Lead", { items: [] });
        setSent(true);
        setForm(empty);
      } catch {
        setServerError("পাঠানো যায়নি। আবার চেষ্টা করুন অথবা সরাসরি কল করুন।");
      }
    });
  };

  if (sent) {
    return (
      <div className="flex flex-col items-center justify-center rounded-lg border bg-card p-10 text-center">
        <CheckCircle2 className="size-14 text-emerald-600" />
        <h2 className="mt-4 font-bangla text-2xl font-bold text-ocean-deep">ধন্যবাদ!</h2>
        <p className="mt-2 max-w-md font-bangla text-muted-foreground">
          আপনার রিকোয়েস্ট আমরা পেয়েছি। আমাদের টিম খুব শীঘ্রই আপনার সাথে যোগাযোগ করবে।
        </p>
        <Button variant="outline" className="mt-6" onClick={() => setSent(false)}>
          আরেকটি রিকোয়েস্ট পাঠান
        </Button>
      </div>
    );
  }

  const error = (key: keyof typeof empty) =>
    errors[key] ? <p className="mt-1 font-bangla text-xs font-semibold text-destructive">{errors[key]}</p> : null;

  return (
    <form onSubmit={submit} noValidate className="rounded-lg border bg-card p-5 md:p-7">
      <h2 className="font-bangla text-xl font-bold text-ocean-deep">ফ্রি কোটেশন / পরামর্শের জন্য লিখুন</h2>
      <div className="mt-5 grid gap-4 font-bangla sm:grid-cols-2">
        <div>
          <label htmlFor="c-name" className="mb-1.5 block text-sm font-semibold">আপনার নাম *</label>
          <input id="c-name" autoComplete="name" maxLength={100} value={form.name} onChange={(e) => set("name", e.target.value)} aria-invalid={!!errors.name} className={cn(fieldClass, "h-11")} />
          {error("name")}
        </div>
        <div>
          <label htmlFor="c-phone" className="mb-1.5 block text-sm font-semibold">মোবাইল নম্বর *</label>
          <input id="c-phone" type="tel" inputMode="tel" autoComplete="tel" maxLength={30} placeholder="01XXXXXXXXX" value={form.phone} onChange={(e) => set("phone", e.target.value)} aria-invalid={!!errors.phone} className={cn(fieldClass, "h-11")} />
          {error("phone")}
        </div>
        <div>
          <label htmlFor="c-email" className="mb-1.5 block text-sm font-semibold">ইমেইল (ঐচ্ছিক)</label>
          <input id="c-email" type="email" autoComplete="email" maxLength={150} value={form.email} onChange={(e) => set("email", e.target.value)} aria-invalid={!!errors.email} className={cn(fieldClass, "h-11")} />
          {error("email")}
        </div>
        <div>
          <label htmlFor="c-location" className="mb-1.5 block text-sm font-semibold">প্রজেক্টের লোকেশন</label>
          <input id="c-location" maxLength={150} placeholder="যেমন: গুলশান, ঢাকা" value={form.location} onChange={(e) => set("location", e.target.value)} className={cn(fieldClass, "h-11")} />
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="c-service" className="mb-1.5 block text-sm font-semibold">কোন সেবা প্রয়োজন?</label>
          <select id="c-service" value={form.service} onChange={(e) => set("service", e.target.value)} className={cn(fieldClass, "h-11")}>
            <option value="">নির্বাচন করুন</option>
            {services.map((s) => (
              <option key={s.value} value={s.value}>{s.label}</option>
            ))}
            <option value="Other">অন্যান্য</option>
          </select>
        </div>
        <div className="sm:col-span-2">
          <label htmlFor="c-message" className="mb-1.5 block text-sm font-semibold">বিস্তারিত *</label>
          <textarea
            id="c-message"
            rows={5}
            maxLength={1500}
            placeholder="পুলের সাইজ, জায়গার ধরন, বাজেট বা যা জানতে চান লিখুন"
            value={form.message}
            onChange={(e) => set("message", e.target.value)}
            aria-invalid={!!errors.message}
            className={cn(fieldClass, "py-2.5")}
          />
          {error("message")}
        </div>
        {/* Hidden from people; bots fill it in */}
        <div className="absolute -left-[9999px]" aria-hidden="true">
          <label htmlFor="c-website">Website</label>
          <input id="c-website" tabIndex={-1} autoComplete="off" value={form.website} onChange={(e) => set("website", e.target.value)} />
        </div>
      </div>
      {serverError && (
        <p role="alert" className="mt-4 rounded-md bg-destructive/10 p-3 font-bangla text-sm font-semibold text-destructive">{serverError}</p>
      )}
      <Button type="submit" size="lg" className="mt-5 h-12 w-full font-bangla text-base font-bold sm:w-auto sm:px-8" disabled={pending}>
        {pending ? <Loader2 className="animate-spin" /> : <Send />} পাঠান
      </Button>
    </form>
  );
}
