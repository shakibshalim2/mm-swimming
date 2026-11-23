"use client";

import { useState, useTransition } from "react";
import { Loader2, MessageCircle, Phone, Trash2, X } from "lucide-react";
import { toast } from "sonner";
import { deleteInquiries, saveInquiryNote, setInquiryStatus } from "@/app/admin/actions/inquiries";
import type { ActionResult } from "@/app/admin/actions/orders";
import { Button } from "@/components/ui/button";
import { formatDateTime } from "@/lib/format";
import { cn } from "@/lib/utils";
import { ConfirmButton } from "./confirm-button";
import { showResult } from "./orders-table";
import { Card, Pill, inputClass } from "./ui";

type Status = "NEW" | "CONTACTED" | "CLOSED";
type Inquiry = {
  id: number;
  name: string;
  phone: string;
  email: string | null;
  service: string | null;
  location: string | null;
  message: string;
  status: Status;
  adminNote: string;
  createdAt: string;
};

const STATUS: Record<Status, { label: string; tone: "amber" | "blue" | "neutral" }> = {
  NEW: { label: "New", tone: "amber" },
  CONTACTED: { label: "Contacted", tone: "blue" },
  CLOSED: { label: "Closed", tone: "neutral" },
};

export function InquiriesList({ inquiries, canDelete }: { inquiries: Inquiry[]; canDelete: boolean }) {
  const [selected, setSelected] = useState<Set<number>>(new Set());
  const [notes, setNotes] = useState<Record<number, string>>({});
  const [pending, startTransition] = useTransition();
  const [running, setRunning] = useState<string | null>(null);

  const ids = inquiries.map((i) => i.id);
  const selectedIds = [...selected].filter((id) => ids.includes(id));

  const run = (name: string, fn: () => Promise<ActionResult>, clear = false) => {
    setRunning(name);
    startTransition(async () => {
      try {
        const r = await fn();
        showResult(r);
        if (clear && r.ok) setSelected(new Set());
      } catch {
        toast.error("কিছু একটা সমস্যা হয়েছে। আবার চেষ্টা করুন।");
      } finally {
        setRunning(null);
      }
    });
  };
  const spin = (name: string) => (pending && running === name ? <Loader2 className="animate-spin" /> : null);
  const toggle = (id: number) =>
    setSelected((s) => {
      const n = new Set(s);
      if (n.has(id)) n.delete(id);
      else n.add(id);
      return n;
    });

  if (inquiries.length === 0) {
    return <Card className="p-12 text-center text-sm text-muted-foreground">এখানে কোনো inquiry নেই।</Card>;
  }

  return (
    <>
      <div className="space-y-3">
        {inquiries.map((i) => {
          const note = notes[i.id] ?? i.adminNote;
          const wa = `https://wa.me/88${i.phone}`;
          return (
            <Card key={i.id} className={cn("p-4", selected.has(i.id) && "border-ocean bg-secondary/40")}>
              <div className="flex items-start gap-3">
                <input
                  type="checkbox"
                  checked={selected.has(i.id)}
                  onChange={() => toggle(i.id)}
                  aria-label={`Select inquiry from ${i.name}`}
                  className="mt-1 size-4 accent-[var(--ocean)]"
                />
                <div className="min-w-0 flex-1 space-y-2">
                  <div className="flex flex-wrap items-center gap-2">
                    <p className="font-bold text-ocean-deep">{i.name}</p>
                    <Pill tone={STATUS[i.status].tone}>{STATUS[i.status].label}</Pill>
                    {i.service && <Pill tone="blue">{i.service}</Pill>}
                    <span className="ml-auto text-xs text-muted-foreground">{formatDateTime(i.createdAt)}</span>
                  </div>
                  <p className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <a href={`tel:${i.phone}`} className="inline-flex items-center gap-1 font-semibold text-ocean hover:underline">
                      <Phone className="size-3.5" /> {i.phone}
                    </a>
                    <a href={wa} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 font-semibold text-emerald-700 hover:underline">
                      <MessageCircle className="size-3.5" /> WhatsApp
                    </a>
                    {i.email && <a href={`mailto:${i.email}`} className="text-muted-foreground hover:underline">{i.email}</a>}
                    {i.location && <span className="text-muted-foreground">📍 {i.location}</span>}
                  </p>
                  <p className="rounded-md bg-muted/60 p-3 font-bangla text-sm whitespace-pre-line">{i.message}</p>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      value={note}
                      maxLength={1000}
                      onChange={(e) => setNotes((n) => ({ ...n, [i.id]: e.target.value }))}
                      placeholder="Admin note (যেমন: কল করা হয়েছে, সাইট ভিজিট শনিবার)"
                      aria-label="Admin note"
                      className={cn(inputClass, "h-8 min-w-48 flex-1 text-xs")}
                    />
                    {note !== i.adminNote && (
                      <Button size="sm" variant="outline" className="h-8" disabled={pending} onClick={() => run(`note-${i.id}`, () => saveInquiryNote(i.id, note))}>
                        {spin(`note-${i.id}`)} Save note
                      </Button>
                    )}
                    {i.status !== "CONTACTED" && (
                      <Button size="sm" variant="outline" className="h-8" disabled={pending} onClick={() => run(`c-${i.id}`, () => setInquiryStatus([i.id], "CONTACTED"))}>
                        {spin(`c-${i.id}`)} Mark contacted
                      </Button>
                    )}
                    {i.status !== "CLOSED" && (
                      <Button size="sm" variant="outline" className="h-8" disabled={pending} onClick={() => run(`x-${i.id}`, () => setInquiryStatus([i.id], "CLOSED"))}>
                        {spin(`x-${i.id}`)} Close
                      </Button>
                    )}
                  </div>
                </div>
              </div>
            </Card>
          );
        })}
      </div>

      {selectedIds.length > 0 && (
        <>
          <div className="fixed inset-x-0 bottom-0 z-40 border-t bg-white/95 shadow-[0_-8px_24px_rgb(0_0_0/0.08)] backdrop-blur lg:left-60">
            <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-2 p-3 md:px-6">
              <span className="flex items-center gap-2 text-sm font-bold">
                <button type="button" onClick={() => setSelected(new Set())} aria-label="Clear selection" className="rounded-sm p-1 hover:bg-muted">
                  <X className="size-4" />
                </button>
                {selectedIds.length} selected
              </span>
              {(["NEW", "CONTACTED", "CLOSED"] as const).map((s) => (
                <Button key={s} size="sm" variant="outline" className="h-9" disabled={pending} onClick={() => run(s, () => setInquiryStatus(selectedIds, s), true)}>
                  {spin(s)} Mark {STATUS[s].label.toLowerCase()}
                </Button>
              ))}
              {canDelete && (
                <div className="ml-auto">
                  <ConfirmButton
                    title={`${selectedIds.length} টি inquiry ডিলিট করবেন?`}
                    description="ডিলিট করা inquiry আর ফেরত আনা যাবে না।"
                    onConfirm={() => run("delete", () => deleteInquiries(selectedIds), true)}
                    disabled={pending}
                  >
                    {spin("delete") ?? <Trash2 />} Delete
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
