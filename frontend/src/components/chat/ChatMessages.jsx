import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";
import "./Chattheme.css";

export default function ChatMessages({ messages, sending }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  return (
    <div className="relative flex-1 overflow-y-auto bg-[#05080a]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(52,211,153,0.8)_1px,transparent_1px)] bg-[length:24px_24px] opacity-[0.035]" />

      <div className="relative z-10 mx-auto max-w-3xl p-6">
        {messages.length === 0 ? (
          <div className="flex h-[60vh] flex-col items-center justify-center gap-4 text-center">
            <div className="relative flex h-14 w-14 items-center justify-center">
              <span className="chat-ring absolute h-full w-full rounded-full border border-emerald-400/30" />
              <span
                className="chat-ring absolute h-full w-full rounded-full border border-emerald-400/20"
                style={{ animationDelay: "0.6s" }}
              />
              <span className="chat-orb-glow h-3 w-3 rounded-full bg-emerald-400" />
            </div>
            <p className="font-mono text-sm uppercase tracking-[0.2em] text-emerald-400/50">
              Awaiting input
            </p>
          </div>
        ) : (
          <div className="space-y-5">
            {messages.map((message, idx) => (
              <MessageBubble key={message.id || message.created_at || idx} message={message} />
            ))}
            <div ref={bottomRef} />
          </div>
        )}

        {sending && (
          <div className="chat-fade-in mt-5 flex items-center gap-3">
            <div className="relative flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10">
              <span className="chat-orb-glow h-2 w-2 rounded-full bg-emerald-400" />
            </div>
            <div className="flex items-center gap-1 rounded-2xl rounded-bl-sm border border-white/[0.06] bg-white/[0.04] px-4 py-3">
              <span className="chat-dot h-1.5 w-1.5 rounded-full bg-emerald-400" style={{ animationDelay: "0s" }} />
              <span className="chat-dot h-1.5 w-1.5 rounded-full bg-emerald-400" style={{ animationDelay: "0.2s" }} />
              <span className="chat-dot h-1.5 w-1.5 rounded-full bg-emerald-400" style={{ animationDelay: "0.4s" }} />
            </div>
          </div>
        )}
      </div>
    </div>
  );
}