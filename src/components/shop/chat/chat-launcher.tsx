"use client";

import { useCallback, useState } from "react";
import dynamic from "next/dynamic";
import { MessageCircle, X } from "lucide-react";

// The panel's code downloads only when someone is about to open the chat
const ChatPanel = dynamic(() => import("./chat-panel"), { ssr: false });

export function ChatLauncher() {
  const [open, setOpen] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const close = useCallback(() => setOpen(false), []);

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
        aria-label={open ? "Close AI assistant" : "Chat with AI assistant"}
        className="fixed right-4 bottom-[5.5rem] z-30 grid size-14 place-items-center rounded-full bg-ocean text-white shadow-lg shadow-black/20 transition-transform hover:scale-105"
      >
        {open ? <X className="size-6" /> : <MessageCircle className="size-6" />}
        {!open && (
          <span className="absolute -top-1 -left-1 rounded-full bg-aqua px-1.5 py-0.5 text-[0.6rem] font-bold text-ocean-deep">AI</span>
        )}
      </button>
      {loaded && open && <ChatPanel onClose={close} />}
    </>
  );
}
