import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";
import "./Chattheme.css";

export default function ChatMessages({ messages, onRetry }) {
  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages]);

  return (
    <div className="relative flex-1 overflow-y-auto bg-[#05080a]">
      <div className="pointer-events-none absolute inset-0 bg-[radial-gradient(rgba(52,211,153,0.8)_1px,transparent_1px)] bg-[length:24px_24px] opacity-[0.035]" />

      <div className="relative z-10 mx-auto w-full max-w-3xl p-3 sm:p-6">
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
              <MessageBubble key={message.id || message.created_at || idx} message={message} onRetry={onRetry} />
            ))}
            <div ref={bottomRef} />
          </div>
        )}

      </div>
    </div>
  );
}
