"use client";

import { useEffect, useRef, useState } from "react";
import { ArrowUp, SlidersHorizontal } from "lucide-react";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetTrigger } from "@/components/ui/sheet";
import { cn } from "@/lib/utils";

/**
 * Phone/tablet filter panel that slides up from the bottom.
 * The filter content is rendered on the server and passed in as children;
 * the sheet closes itself when a filter link is tapped or the price form is sent.
 * Once the toolbar scrolls out of view, a floating Filter button stays at the bottom of the screen.
 */
export function FilterSheet({ activeCount, children }: { activeCount: number; children: React.ReactNode }) {
  const [open, setOpen] = useState(false);
  const [floating, setFloating] = useState(false);
  const anchor = useRef<HTMLSpanElement>(null);
  const close = () => setOpen(false);

  useEffect(() => {
    const el = anchor.current;
    if (!el) return;
    const io = new IntersectionObserver(([e]) => setFloating(!e.isIntersecting && e.boundingClientRect.top < 0));
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const badge = activeCount > 0 && (
    <span className="grid size-5 place-items-center rounded-full bg-aqua text-[0.7rem] font-bold text-ocean-deep">{activeCount}</span>
  );

  return (
    <Sheet open={open} onOpenChange={setOpen}>
      <span ref={anchor} className="inline-flex">
        <SheetTrigger className="inline-flex h-11 shrink-0 items-center gap-2 rounded-lg border bg-white px-4 text-sm font-semibold text-ocean-deep active:bg-shallow">
          <SlidersHorizontal className="size-4" />
          Filter
          {badge}
        </SheetTrigger>
      </span>

      {/* Stays reachable while scrolling through products */}
      <div
        className={cn(
          "fixed bottom-4 left-1/2 z-30 flex -translate-x-1/2 items-center gap-1 rounded-full bg-ocean-deep p-1 text-white shadow-xl shadow-ocean-deep/30 transition-all duration-300 lg:hidden",
          floating && !open ? "translate-y-0 opacity-100" : "pointer-events-none translate-y-6 opacity-0",
        )}
        aria-hidden={!floating}
      >
        <button
          type="button"
          tabIndex={floating ? 0 : -1}
          onClick={() => setOpen(true)}
          className="inline-flex h-11 items-center gap-2 rounded-full bg-ocean px-5 text-sm font-semibold"
        >
          <SlidersHorizontal className="size-4" /> Filter {badge}
        </button>
        <button
          type="button"
          tabIndex={floating ? 0 : -1}
          onClick={() => window.scrollTo({ top: 0, behavior: "smooth" })}
          className="grid size-11 place-items-center rounded-full hover:bg-white/10"
          aria-label="Back to top"
        >
          <ArrowUp className="size-5" />
        </button>
      </div>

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
