"use client";

import { useCallback, useEffect, useRef, useState } from "react";

export type Msg = { role: "user" | "assistant"; content: string };

const STORE_KEY = "mm-chat-v1";
const FALLBACK = "দুঃখিত, এই মুহূর্তে উত্তর দিতে পারছি না। WhatsApp বা ফোনে যোগাযোগ করুন।";

function load(): Msg[] {
  try {
    return JSON.parse(sessionStorage.getItem(STORE_KEY) ?? "[]");
  } catch {
    return [];
  }
}

/**
 * Chat state + streaming. The conversation survives page changes within the visit.
 * Used only inside the client-only chat panel, so reading sessionStorage on first render is safe.
 */
export function useChat() {
  const [messages, setMessages] = useState<Msg[]>(load);
  const [busy, setBusy] = useState(false);
  const abort = useRef<AbortController | null>(null);
  useEffect(() => {
    try {
      if (!busy) sessionStorage.setItem(STORE_KEY, JSON.stringify(messages.slice(-30)));
    } catch {
      // private mode: keep it in memory only
    }
  }, [messages, busy]);
  useEffect(() => () => abort.current?.abort(), []);

  const send = useCallback(
    async (text: string) => {
      const content = text.trim().slice(0, 1000);
      if (!content || busy) return;
      const history: Msg[] = [...messages, { role: "user", content }];
      setMessages([...history, { role: "assistant", content: "" }]);
      setBusy(true);
      const setReply = (reply: string) =>
        setMessages((m) => [...m.slice(0, -1), { role: "assistant", content: reply }]);

      abort.current = new AbortController();
      try {
        const res = await fetch("/api/chat", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ messages: history.filter((m) => m.content).slice(-12) }),
          signal: abort.current.signal,
        });
        if (!res.ok || !res.body) {
          setReply((await res.text().catch(() => "")) || FALLBACK);
          return;
        }
        const reader = res.body.pipeThrough(new TextDecoderStream()).getReader();
        let reply = "";
        for (;;) {
          const { value, done } = await reader.read();
          if (done) break;
          reply += value;
          setReply(reply);
        }
        if (!reply) setReply(FALLBACK);
      } catch (err) {
        if ((err as Error).name !== "AbortError") setReply(FALLBACK);
      } finally {
        setBusy(false);
      }
    },
    [messages, busy],
  );

  const reset = useCallback(() => {
    abort.current?.abort();
    setMessages([]);
  }, []);

  return { messages, busy, send, reset };
}
