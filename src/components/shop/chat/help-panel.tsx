"use client";

import { useEffect, useState } from "react";
import { LifeBuoy, Phone, Search, X } from "lucide-react";
import type { FaqGroup } from "@/config/faqs";
import { site, whatsappLink } from "@/config/site";
import { FaqList } from "../faq/faq-list";
import { WhatsAppIcon } from "../icons";

/** Shown by the chat bubble while the AI assistant is off: searchable FAQs + WhatsApp/call. */
export default function HelpPanel({
  faqs,
  onClose,
  greeting,
  whatsapp,
}: {
  faqs: FaqGroup[];
  onClose: () => void;
  greeting: string | null;
  whatsapp: string;
}) {
  const [query, setQuery] = useState("");
  const [topic, setTopic] = useState("all");

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const q = query.trim().toLowerCase();
  const groups = faqs
    .filter((g) => q || topic === "all" || g.id === topic)
    .map((g) =>
      q
        ? {
            ...g,
            items: g.items.filter((f) =>
              `${f.q} ${f.a}`.toLowerCase().includes(q),
            ),
          }
        : g,
    )
    .filter((g) => g.items.length > 0);
  const chip = (id: string, label: string) => (
    <button
      key={id}
      type="button"
      aria-pressed={topic === id}
      onClick={() => setTopic(id)}
      className={`shrink-0 snap-start rounded-full px-3.5 py-1.5 text-sm font-semibold transition-colors ${
        topic === id
          ? "bg-ocean text-white"
          : "bg-shallow text-ocean-deep hover:bg-accent"
      }`}
    >
      {label}
    </button>
  );

  return (
    <>
      {/* Phones: dim the page behind the sheet; tap outside to close */}
      <div
        className="fixed inset-0 z-50 bg-ocean-deep/45 backdrop-blur-[2px] sm:hidden"
        onClick={onClose}
        aria-hidden="true"
      />
      <section
        role="dialog"
        aria-label="Help"
        className="fixed inset-x-0 bottom-0 z-50 flex h-[88dvh] flex-col overflow-hidden rounded-t-3xl bg-background shadow-2xl animate-in slide-in-from-bottom duration-300 sm:inset-x-auto sm:right-4 sm:bottom-24 sm:h-[min(620px,calc(100dvh-8rem))] sm:w-[400px] sm:rounded-2xl sm:ring-1 sm:ring-border sm:slide-in-from-bottom-4"
      >
        <header className="bg-water relative isolate overflow-hidden px-4 pt-3 pb-4 text-white sm:pt-4">
          <div
            className="relative mx-auto mb-3 h-1.5 w-12 rounded-full bg-white/50 sm:hidden"
            aria-hidden="true"
          />
          <div className="caustics" aria-hidden="true" />
          <div className="relative flex items-center gap-3">
            <span className="grid size-10 place-items-center rounded-full bg-white/15">
              <LifeBuoy className="size-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-lg leading-tight font-bold">
                কীভাবে সাহায্য করতে পারি?
              </p>
              <p className="font-bangla text-sm text-white/85">
                {greeting || "উত্তর খুঁজুন বা সরাসরি কথা বলুন"}
              </p>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="grid size-9 place-items-center rounded-full bg-white/15 hover:bg-white/25"
              aria-label="Close help"
            >
              <X className="size-5" />
            </button>
          </div>
          <label className="relative mt-4 block">
            <span className="sr-only">Search questions</span>
            <Search
              className="pointer-events-none absolute top-1/2 left-3.5 size-4 -translate-y-1/2 text-muted-foreground"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="প্রশ্ন লিখুন… (ডেলিভারি, পেমেন্ট, পুল)"
              className="h-11 w-full rounded-full bg-white pr-4 pl-10 text-base text-foreground outline-none placeholder:text-muted-foreground focus:ring-3 focus:ring-aqua/50 sm:text-sm"
            />
          </label>
        </header>
        <div className="waterline shrink-0" aria-hidden="true" />

        {!q && (
          <div
            className="flex shrink-0 snap-x gap-2 overflow-x-auto scroll-px-4 border-b px-4 py-3 [scrollbar-width:none]"
            role="group"
            aria-label="Topics"
          >
            {chip("all", "সব")}
            {faqs.map((g) => chip(g.id, g.title))}
          </div>
        )}

        <div className="flex-1 overflow-y-auto overscroll-contain px-4 py-3 [&_summary_span]:text-[0.98rem]">
          {groups.length === 0 ? (
            <p className="py-8 text-center font-bangla text-muted-foreground">
              এই প্রশ্নের উত্তর এখানে নেই। নিচের বাটন থেকে WhatsApp বা কল করুন, আমরা
              উত্তর দেব।
            </p>
          ) : (
            <div className="space-y-6">
              {groups.map((g) => (
                <div key={g.id}>
                  <p className="mb-1 text-sm font-semibold text-muted-foreground">
                    {g.title}
                  </p>
                  <FaqList items={g.items} />
                </div>
              ))}
            </div>
          )}
        </div>

        <footer className="grid grid-cols-2 gap-2 border-t bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <a
            href={whatsappLink("আসসালামু আলাইকুম, আমার একটি প্রশ্ন আছে।", whatsapp)}
            target="_blank"
            rel="noopener noreferrer"
            className="flex h-11 items-center justify-center gap-2 rounded-lg bg-whatsapp font-bold text-white hover:bg-whatsapp/90"
          >
            <WhatsAppIcon className="size-5" /> WhatsApp
          </a>
          <a
            href={site.phoneHref}
            className="flex h-11 items-center justify-center gap-2 rounded-lg border border-ocean/30 font-bold text-ocean-deep hover:bg-shallow"
          >
            <Phone className="size-4" /> কল করুন
          </a>
        </footer>
      </section>
    </>
  );
}
