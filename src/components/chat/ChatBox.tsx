"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";

interface ChatMessage {
  id: string;
  userId: string;
  name: string;
  text: string;
  ts: number;
}

interface ChatBoxProps {
  roomId: string | null;
  userId?: string;
  name?: string;
  open: boolean;
  onClose: () => void;
}

export default function ChatBox({ roomId, userId, name, open, onClose }: ChatBoxProps) {
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [draft, setDraft] = useState("");
  const lastIdRef = useRef("");
  const listRef = useRef<HTMLDivElement>(null);

  // Poll for new messages every 1.5s while a room is active.
  useEffect(() => {
    if (!roomId) {
      setMessages([]);
      lastIdRef.current = "";
      return;
    }

    let stopped = false;
    const load = async () => {
      try {
        const res = await fetch(
          `/api/chat?roomId=${encodeURIComponent(roomId)}&lastId=${encodeURIComponent(lastIdRef.current)}`,
        );
        const data = (await res.json()) as { messages: ChatMessage[] };
        if (stopped) return;
        if (data.messages && data.messages.length > 0) {
          setMessages((prev) => [...prev, ...data.messages]);
          lastIdRef.current = data.messages[data.messages.length - 1].id;
        }
      } catch {
        /* retry next tick */
      }
    };

    void load();
    const timer = setInterval(load, 1500);
    return () => {
      stopped = true;
      clearInterval(timer);
    };
  }, [roomId]);

  useEffect(() => {
    listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: "smooth" });
  }, [messages]);

  const send = async (e: FormEvent) => {
    e.preventDefault();
    const text = draft.trim();
    if (!text || !roomId || !userId) return;
    setDraft("");
    try {
      await fetch("/api/chat", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ roomId, userId, name: name ?? "YOU", text }),
      });
    } catch {
      /* transient */
    }
  };

  return (
    <aside
      className={`${
        open ? "fixed inset-x-0 bottom-0 z-30 flex max-h-[55vh] flex-col" : "hidden"
      } border-t-4 border-black bg-white lg:static lg:z-auto lg:flex lg:h-full lg:max-h-none lg:w-80 lg:shrink-0 lg:border-l-4 lg:border-t-0`}
    >
      <div className="flex items-center justify-between border-b-4 border-black bg-slopPink px-4 py-3">
        <h2 className="font-grotesk text-sm font-bold uppercase">Text Chat</h2>
        <button
          onClick={onClose}
          className="border-2 border-black bg-white px-2 font-mono text-xs font-bold uppercase lg:hidden"
          aria-label="Close chat"
        >
          Close
        </button>
      </div>

      <div ref={listRef} className="flex-1 space-y-3 overflow-y-auto p-4">
        {!roomId && (
          <p className="mt-8 text-center font-mono text-xs uppercase text-black/50">
            No active chat yet. Press START to meet someone.
          </p>
        )}
        {messages.map((m) => {
          const mine = m.userId === userId;
          return (
            <div key={m.id} className={`flex ${mine ? "justify-end" : "justify-start"}`}>
              <div
                className={`max-w-[80%] border-2 border-black px-3 py-2 shadow-hard-sm ${
                  mine ? "bg-slopCyan" : "bg-slopYellow"
                }`}
              >
                <p className="font-mono text-[10px] font-bold uppercase">{m.name}</p>
                <p className="break-words font-mono text-sm">{m.text}</p>
              </div>
            </div>
          );
        })}
      </div>

      <form onSubmit={send} className="flex gap-2 border-t-4 border-black p-3">
        <input
          value={draft}
          onChange={(e) => setDraft(e.target.value)}
          placeholder={roomId ? "Say something weird…" : "Waiting for a room…"}
          disabled={!roomId}
          maxLength={500}
          className="nb-input flex-1"
        />
        <button
          type="submit"
          disabled={!roomId}
          className="border-4 border-black bg-slopLime px-4 font-grotesk text-sm font-bold uppercase shadow-hard-sm transition-all active:translate-x-1 active:translate-y-1 active:shadow-none disabled:opacity-40"
        >
          Send
        </button>
      </form>
    </aside>
  );
}
