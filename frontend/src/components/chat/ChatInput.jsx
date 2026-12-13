import { useState, useRef } from "react";
import { ArrowUp, Square } from "lucide-react";
import "./Chattheme.css";

export default function ChatInput({ onSend, onCancel, disabled }) {
  const [text, setText] = useState("");
  const textareaRef = useRef(null);

  async function handleSend() {
    const message = text.trim();
    if (!message) return;

    setText("");
    if (textareaRef.current) textareaRef.current.style.height = "auto";

    await onSend(message);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  function handleInput(e) {
    setText(e.target.value);
    e.target.style.height = "auto";
    e.target.style.height = Math.min(e.target.scrollHeight, 160) + "px";
  }

  return (
    <div className="shrink-0 border-t border-emerald-400/10 bg-[#05080a] p-2 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:p-4">
      <div className="mx-auto flex max-w-3xl items-end gap-2 rounded-2xl border border-emerald-400/15 bg-white/[0.03] p-2 pl-4 shadow-[0_0_30px_rgba(52,211,153,0.05)] backdrop-blur-xl transition-all focus-within:border-emerald-400/40 focus-within:shadow-[0_0_30px_rgba(52,211,153,0.12)]">
        <textarea
          ref={textareaRef}
          value={text}
          onChange={handleInput}
          onKeyDown={handleKeyDown}
          disabled={disabled}
          maxLength={4000}
          rows={1}
          placeholder="Ask anything..."
          className="max-h-40 flex-1 resize-none bg-transparent py-2.5 text-[15px] text-slate-100 placeholder-slate-600 outline-none disabled:opacity-50"
        />

        {disabled ? (
          <button onClick={onCancel} title="Stop generation" aria-label="Stop generation"
            className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full border border-rose-400/40 bg-rose-400/10 text-rose-300 hover:bg-rose-400/20">
            <Square size={14} fill="currentColor" />
          </button>
        ) : (
          <button onClick={handleSend} disabled={!text.trim()}
            className="mb-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-emerald-400 text-slate-950 transition-all hover:bg-emerald-300 hover:shadow-[0_0_16px_rgba(52,211,153,0.5)] disabled:opacity-30 disabled:hover:shadow-none">
            <ArrowUp size={18} strokeWidth={2.5} />
          </button>
        )}
      </div>

      <p className="mx-auto mt-2 hidden max-w-3xl text-center font-mono text-[10px] tracking-wide text-slate-700 sm:block">
        Enter to send · Shift + Enter for new line
      </p>
    </div>
  );
}
