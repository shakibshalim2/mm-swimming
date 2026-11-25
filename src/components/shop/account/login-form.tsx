"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { KeyRound, Loader2, MessageSquareText, PencilLine, ShieldCheck, Smartphone } from "lucide-react";
import { requestLoginCode, verifyLoginCode } from "@/app/(shop)/account/actions";
import { Button } from "@/components/ui/button";
import { toEnglishDigits } from "@/lib/format";
import { cn } from "@/lib/utils";

const fieldClass =
  "h-12 w-full rounded-xl border border-input bg-white px-4 text-base outline-none transition focus:border-ocean focus:ring-3 focus:ring-ring/20";

/** Phone → SMS code → logged in. No password. */
export function LoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<"phone" | "code">("phone");
  const [phone, setPhone] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [note, setNote] = useState<string | null>(null);
  const [wait, setWait] = useState(0);
  const [pending, start] = useTransition();
  const codeRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (wait <= 0) return;
    const t = setTimeout(() => setWait((w) => w - 1), 1000);
    return () => clearTimeout(t);
  }, [wait]);

  const sendCode = () =>
    start(async () => {
      setError(null);
      const r = await requestLoginCode({ phone });
      if (!r.ok) return setError(r.error);
      setNote(r.message ?? null);
      setStep("code");
      setCode("");
      setWait(60);
      setTimeout(() => codeRef.current?.focus(), 50);
    });

  const verify = (value = code) =>
    start(async () => {
      setError(null);
      const r = await verifyLoginCode({ phone, code: value });
      if (!r.ok) return setError(r.error);
      router.refresh();
    });

  return (
    <div className="mx-auto w-full max-w-md overflow-hidden rounded-3xl bg-white shadow-[0_0_0_1px_var(--border),0_24px_60px_-30px_rgba(8,60,110,0.35)]">
      <div className="bg-water relative isolate overflow-hidden px-6 py-7 text-white">
        <div className="caustics" aria-hidden="true" />
        <span className="grid size-12 place-items-center rounded-2xl bg-white/15 ring-1 ring-white/25">
          {step === "phone" ? <Smartphone className="size-6" /> : <KeyRound className="size-6" />}
        </span>
        <h1 className="mt-4 font-display text-2xl font-bold">{step === "phone" ? "আমার অ্যাকাউন্ট" : "কোড দিন"}</h1>
        <p className="mt-1 font-bangla text-sm text-white/85">
          {step === "phone" ? "যে নম্বরে অর্ডার করেছেন সেটি দিন। পাসওয়ার্ড লাগবে না, SMS-এ কোড যাবে।" : `${phone} নম্বরে পাঠানো ৬ সংখ্যার কোডটি লিখুন।`}
        </p>
      </div>
      <div className="waterline" aria-hidden="true" />

      <form
        className="space-y-4 p-6"
        onSubmit={(e) => {
          e.preventDefault();
          if (step === "phone") sendCode();
          else verify();
        }}
      >
        {step === "phone" ? (
          <div>
            <label htmlFor="login-phone" className="mb-1.5 block text-sm font-semibold">মোবাইল নম্বর</label>
            <input
              id="login-phone"
              type="tel"
              inputMode="tel"
              autoComplete="tel"
              maxLength={16}
              placeholder="01XXXXXXXXX"
              value={phone}
              onChange={(e) => setPhone(toEnglishDigits(e.target.value).replace(/[^\d+]/g, ""))}
              className={fieldClass}
              aria-invalid={!!error}
              aria-describedby={error ? "login-error" : undefined}
            />
          </div>
        ) : (
          <div>
            <div className="mb-1.5 flex items-center justify-between">
              <label htmlFor="login-code" className="text-sm font-semibold">লগইন কোড</label>
              <button type="button" onClick={() => { setStep("phone"); setError(null); }} className="inline-flex items-center gap-1 text-sm font-semibold text-ocean hover:underline">
                <PencilLine className="size-3.5" /> নম্বর বদলান
              </button>
            </div>
            <input
              ref={codeRef}
              id="login-code"
              inputMode="numeric"
              autoComplete="one-time-code"
              maxLength={6}
              placeholder="••••••"
              value={code}
              onChange={(e) => {
                const v = toEnglishDigits(e.target.value).replace(/\D/g, "").slice(0, 6);
                setCode(v);
                if (v.length === 6 && !pending) verify(v);
              }}
              className={cn(fieldClass, "text-center font-mono text-2xl tracking-[0.5em]")}
              aria-invalid={!!error}
              aria-describedby={error ? "login-error" : undefined}
            />
            {note && <p className="mt-2 flex items-center gap-1.5 font-bangla text-sm text-muted-foreground"><MessageSquareText className="size-4 shrink-0 text-ocean" /> {note}</p>}
          </div>
        )}

        {error && (
          <p id="login-error" role="alert" className="rounded-xl bg-rose-50 px-3 py-2 font-bangla text-sm font-medium text-rose-700">
            {error}
          </p>
        )}

        <Button type="submit" size="lg" className="h-12 w-full rounded-xl text-base font-bold" disabled={pending || (step === "code" && code.length !== 6)}>
          {pending && <Loader2 className="animate-spin" />}
          {step === "phone" ? "কোড পাঠান" : "লগইন করুন"}
        </Button>

        {step === "code" && (
          <p className="text-center font-bangla text-sm text-muted-foreground">
            কোড পাননি?{" "}
            {wait > 0 ? (
              <span>{wait} সেকেন্ড পর আবার চাইতে পারবেন</span>
            ) : (
              <button type="button" onClick={sendCode} disabled={pending} className="font-semibold text-ocean hover:underline">
                আবার কোড পাঠান
              </button>
            )}
          </p>
        )}
        <p className="flex items-start gap-2 rounded-xl bg-shallow/60 p-3 font-bangla text-xs text-muted-foreground">
          <ShieldCheck className="mt-0.5 size-4 shrink-0 text-ocean" />
          প্রথম অর্ডার দিলেই আপনার নম্বরে অ্যাকাউন্ট নিজে থেকে তৈরি হয়। কোডটি কাউকে দেবেন না — আমরা কখনো ফোন করে কোড চাই না।
        </p>
      </form>
    </div>
  );
}
