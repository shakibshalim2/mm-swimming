"use client";

import { useState } from "react";
import { Loader2, Trash2, X } from "lucide-react";
import { deleteInquiries, setInquiryStatus } from "@/app/admin/actions/inquiries";
import { Button } from "@/components/ui/button";
import { QUOTE_STATUS_META, QUOTE_STATUSES } from "@/lib/quote-status";
import { ConfirmButton } from "../confirm-button";
import { useAdminLang, useT } from "../prefs";
import { Card } from "../ui";
import { useAction } from "../use-action";
import { QuoteCard, type QuoteRow } from "./quote-card";

/** Quotation requests with select-many: change status or delete together. */
export function QuoteList({ rows, canDelete, company }: { rows: QuoteRow[]; canDelete: boolean; company: string }) {
  const t = useT();
  const lang = useAdminLang();
  const { run, busy, pending } = useAction();
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const ids = rows.map((r) => r.id);
  const chosen = [...selected].filter((id) => ids.includes(id));
  const toggle = (id: number) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  if (!rows.length) return <Card className="p-12 text-center font-bangla text-sm text-muted-foreground">{t("Nothing here.", "এখানে কিছু নেই।")}</Card>;
  return (
    <>
      <div className="space-y-3">
        {rows.map((q) => (
          <QuoteCard key={q.id} q={q} company={company} selected={selected.has(q.id)} onToggle={() => toggle(q.id)} />
        ))}
      </div>
      {chosen.length > 0 && (
        <>
          <div className="fixed inset-x-0 bottom-[calc(3.75rem+env(safe-area-inset-bottom))] z-40 border-t bg-card/95 shadow-[0_-8px_24px_rgb(0_0_0/0.08)] backdrop-blur lg:bottom-0 lg:left-64 xl:left-72">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 p-3 md:px-6">
              <span className="flex items-center gap-2 text-sm font-bold">
                <button type="button" onClick={() => setSelected(new Set())} aria-label={t("Clear selection", "বাছাই মুছুন")} className="rounded-sm p-1 hover:bg-muted">
                  <X className="size-4" />
                </button>
                {t(`${chosen.length} selected`, `${chosen.length}টি বাছাই`)}
              </span>
              {QUOTE_STATUSES.map((s) => (
                <Button key={s} size="sm" variant="outline" className="h-9" disabled={pending} onClick={() => run(s, () => setInquiryStatus(chosen, s), () => setSelected(new Set()))}>
                  {busy(s) && <Loader2 className="animate-spin" />} {QUOTE_STATUS_META[s].label[lang]}
                </Button>
              ))}
              {canDelete && (
                <div className="ml-auto">
                  <ConfirmButton
                    title={t(`Delete ${chosen.length} requests?`, `${chosen.length} টি অনুরোধ ডিলিট করবেন?`)}
                    description={t("Deleted requests cannot be brought back.", "ডিলিট করা অনুরোধ আর ফেরত আনা যাবে না।")}
                    onConfirm={() => run("del", () => deleteInquiries(chosen), () => setSelected(new Set()))}
                    disabled={pending}
                  >
                    {busy("del") ? <Loader2 className="animate-spin" /> : <Trash2 />} {t("Delete", "ডিলিট")}
                  </ConfirmButton>
                </div>
              )}
            </div>
          </div>
          <div className="h-20" aria-hidden="true" />
        </>
      )}
    </>
  );
}
