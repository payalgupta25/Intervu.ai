import { useState } from "react";

export default function ChatInput({
  onSend,
  disabled,
}) {
  const [text, setText] = useState("");

  async function handleSend() {
    const message = text.trim();

    if (!message) return;

    setText("");

    await onSend(message);
  }

  function handleKeyDown(e) {
    if (e.key === "Enter" && !e.shiftKey) {
      e.preventDefault();
      handleSend();
    }
  }

  return (
    <div className="border-t border-slate-800 p-4">

      <textarea
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={handleKeyDown}
        disabled={disabled}
        rows={2}
        placeholder="Ask anything..."
        className="w-full resize-none rounded-lg bg-slate-800 p-3 text-white outline-none"
      />

      <div className="mt-3 flex justify-end">

        <button
          onClick={handleSend}
          disabled={disabled}
          className="rounded-lg bg-blue-600 px-5 py-2 text-white hover:bg-blue-700 disabled:opacity-50"
        >
          Send
        </button>

      </div>

    </div>
  );
}