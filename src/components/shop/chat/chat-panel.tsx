"use client";

import { useEffect, useRef, useState } from "react";
import { Bot, Loader2, RotateCcw, SendHorizontal, X } from "lucide-react";
import { site, whatsappLink } from "@/config/site";
import { WhatsAppIcon } from "../icons";
import { MessageText } from "./message-text";
import { useChat } from "./use-chat";

const SUGGESTIONS = ["পুল পরিষ্কারের জন্য কী লাগবে?", "Underwater light এর দাম কত?", "কিভাবে অর্ডার করবো?", "পুল বানাতে চাই"];

export default function ChatPanel({ onClose, greeting, whatsapp }: { onClose: () => void; greeting: string | null; whatsapp: string }) {
  const { messages, busy, send, reset } = useChat();
  const [input, setInput] = useState("");
  const listRef = useRef<HTMLDivElement>(null);
  const inputRef = useRef<HTMLTextAreaElement>(null);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  useEffect(() => {
    // On phones the keyboard would cover the welcome screen, so focus only on bigger screens
    if (window.matchMedia("(min-width: 640px)").matches) inputRef.current?.focus();
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose]);

  const submit = (text: string) => {
    if (!text.trim() || busy) return;
    send(text);
    setInput("");
  };

  return (
    <section
      role="dialog"
      aria-label="AI assistant"
      className="fixed inset-0 z-50 flex flex-col bg-background sm:inset-auto sm:right-4 sm:bottom-24 sm:h-[min(600px,calc(100dvh-8rem))] sm:w-[380px] sm:overflow-hidden sm:rounded-2xl sm:border sm:shadow-2xl"
    >
      <header className="flex items-center gap-3 bg-ocean-deep px-4 py-3 text-white">
        <span className="grid size-9 place-items-center rounded-full bg-white/15">
          <Bot className="size-5" />
        </span>
        <div className="min-w-0 flex-1">
          <p className="leading-tight font-bold">MM Swimming Assistant</p>
          <p className="text-xs text-white/70">AI · সাধারণত কয়েক সেকেন্ডে উত্তর দেয়</p>
        </div>
        {messages.length > 0 && (
          <button type="button" onClick={reset} className="grid size-9 place-items-center rounded-md hover:bg-white/10" aria-label="New chat">
            <RotateCcw className="size-4" />
          </button>
        )}
        <button type="button" onClick={onClose} className="grid size-9 place-items-center rounded-md hover:bg-white/10" aria-label="Close chat">
          <X className="size-5" />
        </button>
      </header>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto overscroll-contain bg-secondary/40 p-4" aria-live="polite">
        <div className="max-w-[85%] rounded-2xl rounded-tl-sm bg-white p-3 font-bangla text-sm shadow-xs">
          {greeting || "আসসালামু আলাইকুম! প্রোডাক্ট, দাম, অর্ডার বা পুল সার্ভিস নিয়ে যেকোনো প্রশ্ন করুন।"}
        </div>
        {messages.length === 0 && (
          <div className="flex flex-wrap gap-2">
            {SUGGESTIONS.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => submit(s)}
                className="rounded-full border border-ocean/30 bg-white px-3 py-1.5 font-bangla text-xs font-semibold text-ocean hover:bg-ocean hover:text-white"
              >
                {s}
              </button>
            ))}
          </div>
        )}
        {messages.map((m, i) =>
          m.role === "user" ? (
            <div key={i} className="ml-auto max-w-[85%] rounded-2xl rounded-tr-sm bg-ocean px-3 py-2 text-sm whitespace-pre-wrap text-white">
              {m.content}
            </div>
          ) : (
            <div key={i} className="max-w-[90%] rounded-2xl rounded-tl-sm bg-white p-3 text-sm leading-relaxed shadow-xs">
              {m.content ? <MessageText text={m.content} /> : <Loader2 className="size-4 animate-spin text-ocean" aria-label="Typing" />}
            </div>
          ),
        )}
      </div>

      <div className="border-t bg-white p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
        <form
          className="flex items-end gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            submit(input);
          }}
        >
          <textarea
            ref={inputRef}
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                submit(input);
              }
            }}
            rows={1}
            maxLength={1000}
            placeholder="আপনার প্রশ্ন লিখুন…"
            aria-label="Message"
            className="max-h-28 min-h-11 flex-1 resize-none rounded-xl border border-input bg-muted/40 px-3 py-2.5 text-base outline-none focus:border-ring focus:bg-white sm:text-sm"
          />
          <button
            type="submit"
            disabled={busy || !input.trim()}
            className="grid size-11 shrink-0 place-items-center rounded-xl bg-ocean text-white disabled:opacity-40"
            aria-label="Send"
          >
            {busy ? <Loader2 className="size-5 animate-spin" /> : <SendHorizontal className="size-5" />}
          </button>
        </form>
        <p className="mt-2 text-center text-[0.7rem] text-muted-foreground">
          AI ভুল করতে পারে। নিশ্চিত হতে{" "}
          <a href={whatsappLink(undefined, whatsapp)} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-0.5 font-semibold text-whatsapp">
            <WhatsAppIcon className="size-3" /> WhatsApp
          </a>{" "}
          বা {site.phone} এ কল করুন।
        </p>
      </div>
    </section>
  );
}
