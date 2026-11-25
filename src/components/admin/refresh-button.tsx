"use client";

import { RefreshCw } from "lucide-react";
import type { ActionResult } from "@/app/admin/actions/orders";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { useAction } from "./use-action";

/** Button that runs a "fetch again" server action. */
export function RefreshButton({ action, label }: { action: () => Promise<ActionResult>; label: string }) {
  const { run, busy, pending } = useAction();
  return (
    <Button type="button" onClick={() => run("refresh", action)} disabled={pending} className="h-10 px-4">
      <RefreshCw className={cn(busy("refresh") && "animate-spin")} /> {label}
    </Button>
  );
}
