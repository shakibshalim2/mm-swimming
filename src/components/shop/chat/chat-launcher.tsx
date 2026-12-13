"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { MessageCircleQuestion, MessageCircle, X } from "lucide-react";
import type { FaqGroup } from "@/config/faqs";

// Panel code downloads only when someone is about to open it
const ChatPanel = dynamic(() => import("./chat-panel"), { ssr: false });
const HelpPanel = dynamic(() => import("./help-panel"), { ssr: false });

/** Floating bubble: AI chat when a DeepSeek key is set, otherwise the FAQ help panel. */
export function ChatLauncher({ ai, faqs, greeting, whatsapp }: { ai: boolean; faqs: FaqGroup[]; greeting: string | null; whatsapp: string }) {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const close = useCallback(() => setOpen(false), []);
  const Icon = ai ? MessageCircle : MessageCircleQuestion;

  return (
    <>
      <button
        type="button"
        onClick={() => {
          setLoaded(true);
          setOpen((o) => !o);
        }}
        onPointerEnter={() => setLoaded(true)}
        aria-expanded={open}
        aria-label={open ? "Close help" : ai ? "Chat with AI assistant" : "Help and questions"}
        className="fixed right-4 bottom-[5.5rem] z-30 grid size-14 place-items-center rounded-full bg-ocean text-white shadow-lg shadow-ocean/30 ring-4 ring-white transition-transform hover:scale-105"
      >
        {open ? <X className="size-6" /> : <Icon className="size-6" />}
        {!open && (
          <span className="absolute -top-1 -left-1 rounded-full bg-aqua px-1.5 py-0.5 text-[0.6rem] font-bold text-ocean-deep">
            {ai ? "AI" : "?"}
          </span>
        )}
      </button>
      {loaded && open && (ai ? <ChatPanel onClose={close} greeting={greeting} whatsapp={whatsapp} /> : <HelpPanel faqs={faqs} onClose={close} greeting={greeting} whatsapp={whatsapp} />)}
    </>
  );
}
