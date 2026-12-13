"use client";

import { useState } from "react";
import { Loader2, PencilLine, Plus, RefreshCw, Save, Trash2, X } from "lucide-react";
import { deleteAdSpends, saveAdSpend, syncAdSpend } from "@/app/admin/actions/ad-spend";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "../confirm-button";
import { Card, inputClass } from "../ui";
import { useAction } from "../use-action";
import { useT } from "../prefs";

export type SpendRow = { id: number; day: string; amount: number; note: string | null; fromMeta: boolean };
type Draft = { id?: number; day: string; amount: string; note: string };

const fmtDay = (d: string) => new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" }).format(new Date(`${d}T00:00:00Z`));
const money = (n: number) => `৳ ${n.toLocaleString("en-IN", { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;

/** Daily ad spend entries: add/edit by hand, pull from Meta, select & delete. */
export function AdSpendList({ rows, today, canDelete, metaConnected }: { rows: SpendRow[]; today: string; canDelete: boolean; metaConnected: boolean }) {
  const [draft, setDraft] = useState<Draft | null>(null);
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const { run, pending, busy } = useAction();
  const t = useT();
  const toggle = (id: number) => setSelected((s) => (s.has(id) ? new Set([...s].filter((x) => x !== id)) : new Set(s).add(id)));

  const save = () => {
    if (!draft) return;
    run("save", () => saveAdSpend({ id: draft.id, day: draft.day, amount: Number(draft.amount) || 0, note: draft.note }), () => setDraft(null));
  };

  const editor = draft && (
    <div className="grid gap-2 border-b bg-shallow/60 p-3 sm:grid-cols-[10rem_10rem_1fr_auto] sm:items-center md:px-5">
      <input type="date" value={draft.day} max={today} onChange={(e) => setDraft({ ...draft, day: e.target.value })} className={inputClass} aria-label={t("Date", "তারিখ")} />
      <input type="number" step="0.01" min={0} value={draft.amount} onChange={(e) => setDraft({ ...draft, amount: e.target.value })} placeholder={t("Spend (৳)", "খরচ (৳)")} className={inputClass} aria-label={t("Spend (৳)", "খরচ (৳)")} />
      <input value={draft.note} onChange={(e) => setDraft({ ...draft, note: e.target.value })} maxLength={200} placeholder={t("Note (e.g. Boost, Google Ads)", "নোট (যেমন Boost, Google Ads)")} className={inputClass} aria-label={t("Note", "নোট")} />
      <div className="flex gap-2">
        <Button type="button" onClick={save} disabled={pending || !draft.amount}>
          {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ")}
        </Button>
        <Button type="button" variant="outline" onClick={() => setDraft(null)} aria-label={t("Cancel", "বাতিল")}>
          <X />
        </Button>
      </div>
    </div>
  );

  return (
    <Card className="overflow-hidden">
      <div className="flex flex-wrap items-center justify-between gap-2 border-b px-4 py-3 md:px-5">
        <p className="font-bold text-ocean-deep">{t("Spend list", "খরচের তালিকা")}</p>
        <div className="flex flex-wrap gap-2">
          {selected.size > 0 && canDelete && (
            <ConfirmButton title={t(`Delete ${selected.size} entries?`, `${selected.size} টি এন্ট্রি ডিলিট করবেন?`)} description={t("Days that came from Meta come back on the next sync.", "Meta থেকে আসা দিন পরের sync-এ আবার আসবে।")} onConfirm={() => run("del", () => deleteAdSpends([...selected]), () => setSelected(new Set()))} disabled={pending}>
              <Trash2 /> {t("Delete", "ডিলিট")} ({selected.size})
            </ConfirmButton>
          )}
          {metaConnected && (
            <Button type="button" variant="outline" disabled={pending} onClick={() => run("sync", syncAdSpend)}>
              {busy("sync") ? <Loader2 className="animate-spin" /> : <RefreshCw />} {t("Sync from Meta", "Meta থেকে আনুন")}
            </Button>
          )}
          <Button type="button" onClick={() => setDraft({ day: today, amount: "", note: "" })} disabled={pending}>
            <Plus /> {t("New spend", "নতুন খরচ")}
          </Button>
        </div>
      </div>
      {draft && !draft.id && editor}
      {rows.length === 0 ? (
        <p className="px-5 py-8 text-center font-bangla text-muted-foreground">{t(
            `No spend yet. Add one with “New spend”${metaConnected ? " or sync from Meta" : ""}.`,
            `এখনো কোনো খরচ নেই। “নতুন খরচ” দিয়ে যোগ করুন${metaConnected ? " বা Meta থেকে আনুন" : ""}।`,
          )}</p>
      ) : (
        <ul className="divide-y">
          {rows.map((r) =>
            draft?.id === r.id ? (
              <li key={r.id}>{editor}</li>
            ) : (
              <li key={r.id} className={cn("grid grid-cols-[auto_1fr_auto] items-center gap-3 px-4 py-3 text-sm md:grid-cols-[auto_10rem_10rem_1fr_auto] md:px-5", selected.has(r.id) && "bg-shallow/60")}>
                <input type="checkbox" checked={selected.has(r.id)} onChange={() => toggle(r.id)} className="size-4 accent-[var(--ocean)]" aria-label={`Select ${r.day}`} />
                <span className="font-semibold">{fmtDay(r.day)}</span>
                <span className="text-right font-bold md:text-left">{money(r.amount)}</span>
                <span className="col-span-2 col-start-2 truncate text-muted-foreground md:col-span-1 md:col-start-auto">
                  {r.note ?? "—"} {r.fromMeta && <span className="ml-1 rounded-full bg-sky-50 px-2 py-0.5 text-xs font-semibold text-sky-700">auto</span>}
                </span>
                <button type="button" onClick={() => setDraft({ id: r.id, day: r.day, amount: String(r.amount), note: r.note ?? "" })} className="row-start-1 col-start-3 grid size-8 place-items-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 md:row-start-auto md:col-start-auto" aria-label="এডিট">
                  <PencilLine className="size-4" />
                </button>
              </li>
            ),
          )}
        </ul>
      )}
    </Card>
  );
}
