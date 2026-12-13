"use client";

import { useEffect, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";
import { useT } from "./prefs";

const clock = new Intl.DateTimeFormat("en-GB", { hour: "numeric", minute: "2-digit", second: "2-digit", timeZone: "Asia/Dhaka" });

/** Reloads the page's data every few seconds while the tab is open, so new orders and courier updates show up by themselves. */
export function AutoRefresh({ seconds = 20 }: { seconds?: number }) {
  const router = useRouter();
  const t = useT();
  const [pending, start] = useTransition();
  const [at, setAt] = useState<Date | null>(null);
  const reload = () => start(() => router.refresh());

  useEffect(() => {
    const id = setInterval(() => {
      // Not while the tab is hidden, or while someone is typing in a form
      if (document.visibilityState !== "visible") return;
      const el = document.activeElement;
      if (el && /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName)) return;
      start(() => router.refresh());
      setAt(new Date());
    }, seconds * 1000);
    return () => clearInterval(id);
  }, [router, seconds]);

  return (
    <button
      type="button"
      onClick={() => {
        reload();
        setAt(new Date());
      }}
      title={t(`New orders and courier updates load every ${seconds} seconds`, `নতুন অর্ডার ও কুরিয়ারের খবর প্রতি ${seconds} সেকেন্ডে নিজে থেকে আসে`)}
      className="inline-flex h-9 items-center gap-1.5 rounded-lg border bg-card px-2.5 text-xs font-semibold text-muted-foreground hover:text-foreground"
    >
      <RefreshCw className={cn("size-3.5", pending && "animate-spin")} />
      <span className="relative flex size-2">
        <span className="absolute inline-flex size-full animate-ping rounded-full bg-emerald-400 opacity-60" />
        <span className="relative inline-flex size-2 rounded-full bg-emerald-500" />
      </span>
      {at ? `${t("Updated", "আপডেট")} ${clock.format(at)}` : t("Live", "লাইভ")}
    </button>
  );
}
