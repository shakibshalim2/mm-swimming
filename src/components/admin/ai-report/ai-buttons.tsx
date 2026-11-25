"use client";

import { Brain, Loader2, RefreshCw } from "lucide-react";
import { regenerateReport, runBusinessBrain } from "@/app/admin/actions/ai-report";
import { Button } from "@/components/ui/button";
import { useAction } from "../use-action";

export function RegenerateButton({ day, disabled }: { day: string; disabled?: boolean }) {
  const { run, busy, pending } = useAction();
  return (
    <Button type="button" variant="outline" disabled={pending || disabled} onClick={() => run("re", () => regenerateReport(day))} className="h-9 rounded-full">
      {busy("re") ? <Loader2 className="animate-spin" /> : <RefreshCw />} নতুন করে বানাও
    </Button>
  );
}

export function BrainButton({ disabled }: { disabled?: boolean }) {
  const { run, busy, pending } = useAction();
  return (
    <Button type="button" disabled={pending || disabled} onClick={() => run("brain", runBusinessBrain)} className="h-10 rounded-full px-5">
      {busy("brain") ? <Loader2 className="animate-spin" /> : <Brain />} {busy("brain") ? "বিশ্লেষণ চলছে… (৩০ সেকেন্ড পর্যন্ত)" : "বিশ্লেষণ দেখাও"}
    </Button>
  );
}
