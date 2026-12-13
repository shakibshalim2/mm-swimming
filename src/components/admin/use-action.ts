"use client";

import { useState, useTransition } from "react";
import { toast } from "sonner";
import type { ActionResult } from "@/app/admin/actions/orders";
import { showResult } from "./orders-table";
import { useT } from "./prefs";

/** Runs a server action, shows the result as a toast and remembers which button is busy. */
export function useAction() {
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<string | null>(null);
  const t = useT();

  const run = (name: string, fn: () => Promise<ActionResult>, after?: (r: ActionResult) => void) => {
    setRunning(name);
    startTransition(async () => {
      try {
        const r = await fn();
        showResult(r);
        if (r.ok) after?.(r);
      } catch {
        toast.error(t("Something went wrong. Please try again.", "কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।"));
      } finally {
        setRunning(null);
      }
    });
  };

  return { run, pending, busy: (name: string) => pending && running === name };
}

/** Uploads one image through the admin upload API and returns its URL. */
export async function uploadImage(file: File, folder: "products" | "gallery"): Promise<string> {
  const body = new FormData();
  body.append("file", file);
  const res = await fetch(`/api/admin/upload?folder=${folder}`, { method: "POST", body });
  const json = (await res.json().catch(() => ({}))) as { url?: string; error?: string };
  if (!res.ok || !json.url) throw new Error(json.error || "Upload failed");
  return json.url;
}
