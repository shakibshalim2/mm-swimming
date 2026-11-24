"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { CheckCircle2, CircleAlert, Copy, Eye, KeyRound, Loader2, RefreshCw, Save, Trash2, Wallet } from "lucide-react";
import { toast } from "sonner";
import {
  generateWebhookToken,
  removeSteadfastKeys,
  revealWebhookToken,
  saveSteadfastKeys,
  testSteadfast,
} from "@/app/admin/actions/integrations";
import type { ActionResult } from "@/app/admin/actions/orders";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { showResult } from "./orders-table";
import { Card, inputClass, labelClass } from "./ui";

type Status = {
  steadfastApiKey: string | null;
  steadfastSecretKey: string | null;
  steadfastWebhookToken: string | null;
  steadfastReady: boolean;
  webhookReady: boolean;
  unreadable: boolean;
};

function State({ ok, yes, no }: { ok: boolean; yes: string; no: string }) {
  return ok ? (
    <p className="flex items-center gap-2 text-sm font-semibold text-emerald-700">
      <CheckCircle2 className="size-4" /> {yes}
    </p>
  ) : (
    <p className="flex items-center gap-2 text-sm font-semibold text-amber-700">
      <CircleAlert className="size-4" /> {no}
    </p>
  );
}

async function copy(text: string) {
  try {
    await navigator.clipboard.writeText(text);
    toast.success("কপি হয়েছে");
  } catch {
    toast.error("কপি করা যায়নি, হাতে সিলেক্ট করে কপি করুন");
  }
}

export function IntegrationsPanel({ status, webhookUrl, canRemove }: { status: Status; webhookUrl: string; canRemove: boolean }) {
  const [keys, setKeys] = useState({ apiKey: "", secretKey: "" });
  const [token, setToken] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<string | null>(null);

  const run = <T extends ActionResult>(name: string, fn: () => Promise<T>, after?: (r: T) => void) => {
    setRunning(name);
    startTransition(async () => {
      try {
        const r = await fn();
        showResult(r);
        if (r.ok) after?.(r);
      } catch {
        toast.error("কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      } finally {
        setRunning(null);
      }
    });
  };
  const spin = (name: string, icon: React.ReactNode) => (pending && running === name ? <Loader2 className="animate-spin" /> : icon);

  return (
    <div className="space-y-6">
      {status.unreadable && (
        <p className="rounded-md border border-amber-200 bg-amber-50 p-3 text-sm text-amber-900">
          আগের সেভ করা কিছু key পড়া যাচ্ছে না (server-এর AUTH_SECRET পরিবর্তন হয়েছে)। key গুলো আবার বসান।
        </p>
      )}

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-2">
        {/* Steadfast API keys */}
        <Card className="p-4 md:p-5">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-ocean-deep">Steadfast Courier API</h2>
            <State ok={status.steadfastReady} yes="Connected" no="সেট করা নেই" />
          </div>
          <p className="mb-4 text-sm text-muted-foreground">
            Steadfast merchant panel → API থেকে API Key ও Secret Key কপি করে এখানে বসান। এরপর Orders থেকে এক ক্লিকে / bulk-এ পার্সেল পাঠানো যাবে।
          </p>
          <form
            className="space-y-3"
            onSubmit={(e) => {
              e.preventDefault();
              run("save", () => saveSteadfastKeys(keys), () => setKeys({ apiKey: "", secretKey: "" }));
            }}
          >
            <div>
              <label className={labelClass} htmlFor="sf-api">
                API Key {status.steadfastApiKey && <span className="font-mono normal-case text-muted-foreground">(সেভ করা: {status.steadfastApiKey})</span>}
              </label>
              <input
                id="sf-api"
                type="password"
                autoComplete="off"
                spellCheck={false}
                maxLength={200}
                value={keys.apiKey}
                onChange={(e) => setKeys({ ...keys, apiKey: e.target.value.trim() })}
                placeholder={status.steadfastApiKey ? "নতুন key দিলে পুরোনোটা বদলে যাবে" : "API Key"}
                className={cn(inputClass, "font-mono")}
              />
            </div>
            <div>
              <label className={labelClass} htmlFor="sf-secret">
                Secret Key {status.steadfastSecretKey && <span className="font-mono normal-case text-muted-foreground">(সেভ করা: {status.steadfastSecretKey})</span>}
              </label>
              <input
                id="sf-secret"
                type="password"
                autoComplete="off"
                spellCheck={false}
                maxLength={200}
                value={keys.secretKey}
                onChange={(e) => setKeys({ ...keys, secretKey: e.target.value.trim() })}
                placeholder={status.steadfastSecretKey ? "নতুন key দিলে পুরোনোটা বদলে যাবে" : "Secret Key"}
                className={cn(inputClass, "font-mono")}
              />
            </div>
            <div className="flex flex-wrap gap-2 pt-1">
              <Button type="submit" disabled={pending || (!keys.apiKey && !keys.secretKey)}>
                {spin("save", <Save />)} Save keys
              </Button>
              <Button type="button" variant="outline" disabled={pending || !status.steadfastReady} onClick={() => run("test", testSteadfast)}>
                {spin("test", <Wallet />)} Test connection
              </Button>
              {canRemove && (status.steadfastApiKey || status.steadfastSecretKey) && (
                <ConfirmButton
                  title="Steadfast key মুছে ফেলবেন?"
                  description="মুছে ফেললে Orders থেকে Steadfast-এ পার্সেল পাঠানো বন্ধ হয়ে যাবে।"
                  onConfirm={() => run("remove", removeSteadfastKeys)}
                  disabled={pending}
                  variant="outline"
                >
                  <Trash2 /> Remove
                </ConfirmButton>
              )}
            </div>
          </form>
        </Card>

        {/* Webhook */}
        <Card className="p-4 md:p-5">
          <div className="mb-1 flex flex-wrap items-center justify-between gap-2">
            <h2 className="font-bold text-ocean-deep">Steadfast auto status (webhook)</h2>
            <State ok={status.webhookReady} yes="Token সেট করা আছে" no="Token নেই" />
          </div>
          <p className="mb-4 text-sm text-muted-foreground">
            পার্সেল ডেলিভারি বা রিটার্ন হলে অর্ডারের স্ট্যাটাস নিজে থেকে আপডেট হবে। Steadfast panel → Webhook-এ নিচের URL ও token বসান।
          </p>
          <div className="space-y-3">
            <div>
              <span className={labelClass}>Callback URL</span>
              <div className="flex gap-2">
                <code className="min-w-0 flex-1 truncate rounded-md border bg-muted/50 px-3 py-2 text-xs">{webhookUrl}</code>
                <Button type="button" size="sm" variant="outline" className="h-9" onClick={() => copy(webhookUrl)} aria-label="Copy URL">
                  <Copy />
                </Button>
              </div>
            </div>
            <div>
              <span className={labelClass}>Auth token</span>
              <div className="flex gap-2">
                <code className="min-w-0 flex-1 truncate rounded-md border bg-muted/50 px-3 py-2 font-mono text-xs">
                  {token ?? status.steadfastWebhookToken ?? "— এখনো তৈরি হয়নি —"}
                </code>
                {token ? (
                  <Button type="button" size="sm" variant="outline" className="h-9" onClick={() => copy(token)} aria-label="Copy token">
                    <Copy />
                  </Button>
                ) : (
                  status.webhookReady && (
                    <Button
                      type="button"
                      size="sm"
                      variant="outline"
                      className="h-9"
                      disabled={pending}
                      onClick={() => run("reveal", revealWebhookToken, (r) => setToken(r.token ?? null))}
                    >
                      {spin("reveal", <Eye />)} Show
                    </Button>
                  )
                )}
              </div>
            </div>
            {status.webhookReady ? (
              <ConfirmButton
                title="নতুন token তৈরি করবেন?"
                description="পুরোনো token সাথে সাথে বন্ধ হয়ে যাবে। নতুন token টি Steadfast panel-এ আবার বসাতে হবে।"
                confirmLabel="Generate"
                onConfirm={() => run("gen", generateWebhookToken, (r) => setToken(r.token ?? null))}
                disabled={pending}
                variant="outline"
              >
                <RefreshCw /> New token
              </ConfirmButton>
            ) : (
              <Button type="button" disabled={pending} onClick={() => run("gen", generateWebhookToken, (r) => setToken(r.token ?? null))}>
                {spin("gen", <KeyRound />)} Generate token
              </Button>
            )}
          </div>
        </Card>
      </div>

      <Card className="p-4 text-sm text-muted-foreground md:p-5">
        <p className="font-semibold text-foreground">Meta Pixel ও Google Tag Manager</p>
        <p className="mt-1">
          এগুলো public ID (secret নয়), তাই{" "}
          <Link href="/admin/settings" className="font-semibold text-ocean hover:underline">Settings</Link> পেজ থেকে বসানো হয়।
        </p>
      </Card>
    </div>
  );
}
