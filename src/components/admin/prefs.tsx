"use client";

import { createContext, useContext, useEffect, useSyncExternalStore, useTransition } from "react";
import { Moon, Sun } from "lucide-react";
import { setAdminLang } from "@/app/admin/actions/prefs";
import { makeT, type AdminLang, type Bi } from "@/lib/admin-i18n";
import { cn } from "@/lib/utils";

const LangContext = createContext<AdminLang>("bn");

/** Admin language (from the server cookie). The light/dark theme lives in this browser: see ADMIN_THEME_KEY. */
export function AdminPrefsProvider({ lang, children }: { lang: AdminLang; children: React.ReactNode }) {
  return <LangContext.Provider value={lang}>{children}</LangContext.Provider>;
}

/** localStorage key; the root layout's early script reads it so /admin pages open dark without a flash */
export const ADMIN_THEME_KEY = "mm-admin-theme";

function applyTheme(dark: boolean) {
  const html = document.documentElement;
  html.classList.toggle("dark", dark);
  html.style.colorScheme = dark ? "dark" : "light";
}

export const useAdminLang = () => useContext(LangContext);

/** Client components: const t = useT(); t("Save", "সেভ করুন") */
export function useT() {
  return makeT(useContext(LangContext));
}

/** Text from a config file in the current language */
export function useBi() {
  const lang = useContext(LangContext);
  return (text: Bi) => text[lang];
}

const pill = "grid h-8 place-items-center rounded-full px-2.5 text-xs font-bold transition-colors";

export function LangSwitch({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const lang = useAdminLang();
  const [pending, start] = useTransition();
  const choose = (next: AdminLang) => next !== lang && start(() => setAdminLang(next));
  const on = tone === "dark" ? "bg-white text-ocean-deep" : "bg-ocean text-white";
  const off = tone === "dark" ? "text-white/75 hover:text-white" : "text-muted-foreground hover:text-foreground";
  return (
    <div
      role="group"
      aria-label="Language / ভাষা"
      className={cn("inline-flex rounded-full p-0.5 ring-1", tone === "dark" ? "bg-white/10 ring-white/15" : "bg-muted ring-border", pending && "opacity-60", className)}
    >
      <button type="button" lang="bn" aria-pressed={lang === "bn"} onClick={() => choose("bn")} className={cn(pill, "font-bangla", lang === "bn" ? on : off)}>
        বাংলা
      </button>
      <button type="button" lang="en" aria-pressed={lang === "en"} onClick={() => choose("en")} className={cn(pill, lang === "en" ? on : off)}>
        EN
      </button>
    </div>
  );
}

// The <html> class is the source of truth, so every switch on the page stays in step
const THEME_EVENT = "admin-theme-change";
const subscribeTheme = (cb: () => void) => {
  window.addEventListener(THEME_EVENT, cb);
  return () => window.removeEventListener(THEME_EVENT, cb);
};
const isDarkNow = () => document.documentElement.classList.contains("dark");

export function ThemeSwitch({ className, tone = "light" }: { className?: string; tone?: "light" | "dark" }) {
  const t = useT();
  const dark = useSyncExternalStore(subscribeTheme, isDarkNow, () => false);
  // Coming from the shop (client navigation) the early script has not run: apply the saved theme now
  useEffect(() => {
    applyTheme(localStorage.getItem(ADMIN_THEME_KEY) === "dark");
    window.dispatchEvent(new Event(THEME_EVENT));
  }, []);
  const toggle = () => {
    try {
      localStorage.setItem(ADMIN_THEME_KEY, dark ? "light" : "dark");
    } catch {}
    applyTheme(!dark);
    window.dispatchEvent(new Event(THEME_EVENT));
  };
  const label = dark ? t("Switch to light mode", "লাইট মোডে যান") : t("Switch to dark mode", "ডার্ক মোডে যান");
  return (
    <button
      type="button"
      onClick={toggle}
      aria-label={label}
      title={label}
      className={cn(
        "grid size-9 place-items-center rounded-full transition-colors",
        tone === "dark" ? "bg-white/10 text-white hover:bg-white/20" : "bg-muted text-foreground/80 ring-1 ring-border hover:text-foreground",
        className,
      )}
    >
      {dark ? <Sun className="size-4" /> : <Moon className="size-4" />}
    </button>
  );
}
