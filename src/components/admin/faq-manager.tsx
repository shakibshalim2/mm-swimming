"use client";

import { useState } from "react";
import { Loader2, PencilLine, Plus, Save, Trash2, X } from "lucide-react";
import { deleteFaq, saveFaq } from "@/app/admin/actions/faq";
import { Button } from "@/components/ui/button";
import { Switch } from "@/components/ui/switch";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { useT } from "./prefs";
import { Card, inputClass, labelClass } from "./ui";
import { useAction } from "./use-action";

export type FaqItem = { id: number | null; group: string; question: string; answer: string; isActive: boolean; sortOrder: number };

/** FAQ list grouped by topic, with inline add / edit / hide / delete. */
export function FaqManager({ groups, items, canDelete }: { groups: { id: string; title: string }[]; items: FaqItem[]; canDelete: boolean }) {
  const [edit, setEdit] = useState<FaqItem | null>(null);
  const { run, pending, busy } = useAction();
  const t = useT();

  const editor = (f: FaqItem) => (
    <div className="space-y-3 bg-shallow/50 p-4">
      <div>
        <label className={labelClass} htmlFor="faq-q">{t("Question", "প্রশ্ন")}</label>
        <input id="faq-q" value={f.question} maxLength={200} onChange={(e) => setEdit({ ...f, question: e.target.value })} className={inputClass} />
      </div>
      <div>
        <label className={labelClass} htmlFor="faq-a">{t("Answer", "উত্তর")}</label>
        <textarea id="faq-a" rows={4} value={f.answer} maxLength={1500} onChange={(e) => setEdit({ ...f, answer: e.target.value })} className={cn(inputClass, "h-auto py-2")} />
        <p className="mt-1 text-xs text-muted-foreground">{"{inside}"} / {"{outside}"} {t("are replaced by the delivery charges from Settings.", "লিখলে Settings-এর ডেলিভারি চার্জ বসে যাবে।")}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3">
        <select value={f.group} onChange={(e) => setEdit({ ...f, group: e.target.value })} className={cn(inputClass, "w-auto")} aria-label={t("Topic", "বিষয়")}>
          {groups.map((g) => (
            <option key={g.id} value={g.id}>
              {g.title}
            </option>
          ))}
        </select>
        <label className="flex items-center gap-2 text-sm font-semibold">
          <Switch checked={f.isActive} onCheckedChange={(isActive) => setEdit({ ...f, isActive })} /> {t("Show on website", "ওয়েবসাইটে দেখাও")}
        </label>
        <div className="ml-auto flex gap-2">
          <Button type="button" variant="outline" onClick={() => setEdit(null)}>
            <X /> {t("Cancel", "বাতিল")}
          </Button>
          <Button type="button" disabled={pending} onClick={() => run("save", () => saveFaq(f), () => setEdit(null))}>
            {busy("save") ? <Loader2 className="animate-spin" /> : <Save />} {t("Save", "সেভ")}
          </Button>
        </div>
      </div>
    </div>
  );

  return (
    <div className="grid gap-5 xl:grid-cols-2">
      {groups.map((g) => {
        const list = items.filter((f) => f.group === g.id);
        return (
          <Card key={g.id} className="overflow-hidden">
            <div className="flex items-center justify-between border-b px-4 py-3">
              <h2 className="font-bold text-ocean-deep">
                {g.title} <span className="text-sm font-normal text-muted-foreground">({list.length})</span>
              </h2>
              <Button type="button" variant="outline" size="sm" disabled={!!edit} onClick={() => setEdit({ id: null, group: g.id, question: "", answer: "", isActive: true, sortOrder: list.length })}>
                <Plus /> {t("Question", "প্রশ্ন")}
              </Button>
            </div>
            {edit && !edit.id && edit.group === g.id && editor(edit)}
            <ul className="divide-y">
              {list.map((f) =>
                edit?.id === f.id ? (
                  <li key={f.id}>{editor(edit)}</li>
                ) : (
                  <li key={f.id} className={cn("flex items-start gap-3 px-4 py-3", !f.isActive && "opacity-60")}>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold">{f.question}</p>
                      <p className="line-clamp-2 font-bangla text-sm text-muted-foreground">{f.answer}</p>
                      {!f.isActive && <span className="mt-1 inline-block rounded-full bg-muted px-2 py-0.5 text-xs font-semibold">{t("Hidden", "লুকানো")}</span>}
                    </div>
                    <button type="button" onClick={() => setEdit(f)} disabled={!!edit} className="grid size-8 shrink-0 place-items-center rounded-lg bg-amber-50 text-amber-700 hover:bg-amber-100 disabled:opacity-40" aria-label={t("Edit", "এডিট")}>
                      <PencilLine className="size-4" />
                    </button>
                    {canDelete && (
                      <ConfirmButton title={t("Delete this question?", "প্রশ্ন ডিলিট করবেন?")} description={f.question} onConfirm={() => run(`d${f.id}`, () => deleteFaq(f.id))} disabled={pending} size="sm">
                        <Trash2 />
                      </ConfirmButton>
                    )}
                  </li>
                ),
              )}
            </ul>
          </Card>
        );
      })}
    </div>
  );
}
