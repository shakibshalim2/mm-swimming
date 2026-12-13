"use client";

import { useState } from "react";
import { Check, Loader2, MessageCircle, Phone, X } from "lucide-react";
import { updateCheckoutDraft } from "@/app/admin/actions/checkouts";
import { Button } from "@/components/ui/button";
import { formatPrice } from "@/lib/format";
import { useT } from "./prefs";
import { Card, Pill, inputClass } from "./ui";
import { useAction } from "./use-action";

export type DraftRow = {
  id: number;
  phone: string;
  name: string;
  location: string;
  items: { name: string; quantity: number; price: number }[];
  total: number;
  status: string;
  note: string;
  orderNumber: string | null;
  updated: string;
};

const wa = (phone: string, text: string) => `https://wa.me/88${phone}?text=${encodeURIComponent(text)}`;

/** People who gave a phone number at checkout but did not order: call or WhatsApp them, then mark it. */
export function CheckoutDrafts({ rows, company }: { rows: DraftRow[]; company: string }) {
  const t = useT();
  const { run, busy, pending } = useAction();
  const [notes, setNotes] = useState<Record<number, string>>({});

  if (!rows.length) return <Card className="p-10 text-center font-bangla text-muted-foreground">{t("Nothing here.", "এখানে কিছু নেই।")}</Card>;
  return (
    <ul className="grid gap-3 lg:grid-cols-2">
      {rows.map((r) => {
        const note = notes[r.id] ?? r.note;
        const message = `আসসালামু আলাইকুম${r.name ? ` ${r.name}` : ""}, ${company} থেকে বলছি। আপনি ${r.items.map((i) => i.name).join(", ")} অর্ডার করতে গিয়ে শেষ করেননি। কোনো সাহায্য লাগলে জানাবেন, আমরা অর্ডারটি করে দিতে পারি।`;
        return (
          <li key={r.id}>
            <Card className="h-full p-4">
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-bold text-ocean-deep">{r.name || t("(no name)", "(নাম দেননি)")}</span>
                {r.status === "OPEN" && <Pill tone="amber">{t("Not contacted", "যোগাযোগ হয়নি")}</Pill>}
                {r.status === "CONTACTED" && <Pill tone="blue">{t("Contacted", "কথা হয়েছে")}</Pill>}
                {r.status === "DISMISSED" && <Pill>{t("Not needed", "দরকার নেই")}</Pill>}
                {r.status === "ORDERED" && <Pill tone="green">{t(`Ordered ${r.orderNumber ?? ""}`, `অর্ডার হয়েছে ${r.orderNumber ?? ""}`)}</Pill>}
                <span className="ml-auto text-xs text-muted-foreground">{r.updated}</span>
              </div>
              <p className="mt-1 text-sm">
                {r.phone}
                {r.location ? ` · ${r.location}` : ""}
              </p>
              <ul className="mt-2 space-y-0.5 text-xs">
                {r.items.map((i) => (
                  <li key={i.name}>
                    {i.name} × {i.quantity} · {formatPrice(i.price * i.quantity)}
                  </li>
                ))}
              </ul>
              <p className="mt-1 text-sm font-bold">
                {t("Cart", "কার্ট")}: {formatPrice(r.total)}
              </p>
              <div className="mt-3 flex flex-wrap gap-2">
                <a href={`tel:${r.phone}`} className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-shallow px-3 text-sm font-semibold text-ocean">
                  <Phone className="size-4" /> {t("Call", "কল")}
                </a>
                <a href={wa(r.phone, message)} target="_blank" rel="noreferrer" className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-emerald-50 px-3 text-sm font-semibold text-emerald-700">
                  <MessageCircle className="size-4" /> WhatsApp
                </a>
              </div>
              {r.status !== "ORDERED" && (
                <div className="mt-3 flex flex-wrap items-center gap-2 border-t pt-3">
                  <input
                    value={note}
                    maxLength={300}
                    onChange={(e) => setNotes((n) => ({ ...n, [r.id]: e.target.value }))}
                    placeholder={t("Note (e.g. will order tomorrow)", "নোট (যেমন: কাল অর্ডার করবেন)")}
                    aria-label={t("Note", "নোট")}
                    className={`${inputClass} h-9 min-w-40 flex-1 text-xs`}
                  />
                  <Button size="sm" variant="outline" className="h-9" disabled={pending} onClick={() => run(`c${r.id}`, () => updateCheckoutDraft({ id: r.id, status: "CONTACTED", note }))}>
                    {busy(`c${r.id}`) ? <Loader2 className="animate-spin" /> : <Check />} {t("Talked", "কথা হয়েছে")}
                  </Button>
                  {r.status !== "DISMISSED" && (
                    <Button size="sm" variant="ghost" className="h-9" disabled={pending} onClick={() => run(`d${r.id}`, () => updateCheckoutDraft({ id: r.id, status: "DISMISSED", note }))}>
                      {busy(`d${r.id}`) ? <Loader2 className="animate-spin" /> : <X />} {t("Not needed", "দরকার নেই")}
                    </Button>
                  )}
                </div>
              )}
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
