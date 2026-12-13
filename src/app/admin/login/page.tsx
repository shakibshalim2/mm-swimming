import { Suspense } from "react";
import type { Metadata } from "next";
import { AdminPrefsProvider, LangSwitch } from "@/components/admin/prefs";
import { makeT } from "@/lib/admin-i18n";
import { getAdminLang } from "@/lib/admin-lang";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Login" };

export default function LoginPage() {
  return (
    <div className="bg-water relative isolate grid min-h-screen place-items-center overflow-hidden px-4 py-10">
      <div className="caustics" aria-hidden="true" />
      <Suspense fallback={<div className="relative h-96 w-full max-w-sm rounded-xl bg-white/90 shadow-2xl" />}>
        <LoginCard />
      </Suspense>
    </div>
  );
}

async function LoginCard() {
  const lang = await getAdminLang();
  const t = makeT(lang);
  return (
    <AdminPrefsProvider lang={lang}>
      <div className="relative w-full max-w-sm rounded-xl bg-white p-6 shadow-2xl md:p-8">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="font-display text-2xl font-bold text-ocean-deep">MM Swimming</p>
            <p className="text-xs font-semibold tracking-wide text-ocean">{t("Admin Panel", "অ্যাডমিন প্যানেল")}</p>
          </div>
          <LangSwitch />
        </div>
        <h1 className="mt-6 text-lg font-bold">{t("Sign in", "লগইন করুন")}</h1>
        <LoginForm />
      </div>
    </AdminPrefsProvider>
  );
}
