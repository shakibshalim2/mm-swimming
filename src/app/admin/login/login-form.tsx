"use client";

import { useActionState } from "react";
import { Loader2 } from "lucide-react";
import { login, type LoginState } from "@/app/admin/actions/auth";
import { Button } from "@/components/ui/button";
import { useT } from "@/components/admin/prefs";
import { inputClass, labelClass } from "@/components/admin/ui";

export function LoginForm() {
  const t = useT();
  const [state, action, pending] = useActionState<LoginState, FormData>(login, undefined);
  return (
    <form action={action} className="mt-4 space-y-4">
      <div>
        <label htmlFor="email" className={labelClass}>{t("Email", "ইমেইল")}</label>
        <input
          id="email"
          name="email"
          type="email"
          autoComplete="username"
          required
          defaultValue={state?.email}
          className={`${inputClass} h-10`}
        />
      </div>
      <div>
        <label htmlFor="password" className={labelClass}>{t("Password", "পাসওয়ার্ড")}</label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className={`${inputClass} h-10`} />
      </div>
      {state?.error && (
        <p role="alert" className="rounded-md bg-destructive/10 p-2.5 text-sm font-semibold text-destructive">
          {state.error}
        </p>
      )}
      <Button type="submit" size="lg" className="h-10 w-full font-bold" disabled={pending}>
        {pending && <Loader2 className="animate-spin" />} {t("Sign in", "লগইন")}
      </Button>
    </form>
  );
}
