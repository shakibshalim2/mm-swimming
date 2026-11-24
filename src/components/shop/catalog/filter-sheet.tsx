"use client";

import { useState } from "react";
import { SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";

/**
 * Phone/tablet filter panel that slides up from the bottom.
 * The filter content is rendered on the server and passed in as children;
 * the sheet closes itself when a filter link is tapped or the price form is sent.
 */
export function FilterSheet({ activeCount, children }: { activeCount: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const close = () => setOpen(false);

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <SheetTrigger className="inline-flex h-10 shrink-0 items-center gap-2 rounded-md border bg-white px-3.5 text-sm font-semibold text-ocean-deep active:bg-secondary">
        <SlidersHorizontal className="size-4" />
        Filter
        {activeCount > 0 && (
          <span className="grid size-5 place-items-center rounded-full bg-ocean text-[0.7rem] text-white">{activeCount}</span>
        )}
      </SheetTrigger>
      <SheetContent side="bottom" className="max-h-[85dvh] gap-0 rounded-t-2xl pb-[env(safe-area-inset-bottom)]">
        <div className="mx-auto mt-2 h-1.5 w-12 rounded-full bg-muted" aria-hidden="true" />
        <SheetHeader className="border-b pb-3">
          <SheetTitle className="text-lg font-bold text-ocean-deep">Filter products</SheetTitle>
        </SheetHeader>
        <div
          className="space-y-6 overflow-y-auto overscroll-contain p-4"
          onClickCapture={(e) => {
            if ((e.target as Element).closest("a")) close();
          }}
          onSubmitCapture={close}
        >
          {children}
        </div>
      </SheetContent>
    </Sheet>
  );
}
