import { useEffect, useRef } from "react";
import MessageBubble from "./MessageBubble";

export default function ChatMessages({ messages, sending }) {

  const bottomRef = useRef(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({
      behavior: "smooth",
    });
  }, [messages]);

  return (
    <div className="flex-1 overflow-y-auto p-6">

      {messages.length === 0 ? (

        <div className="h-full flex items-center justify-center text-slate-500">
          Start a conversation 👋
        </div>

      ) : (

        <div className="space-y-4">

          {messages.map((message) => (
            <MessageBubble
              key={message.id}
              message={message}
            />
          ))}

          <div ref={bottomRef} />

        </div>

      )}

      {sending && (
  <div className="flex justify-start">
    <div className="rounded-xl bg-slate-800 px-4 py-3 text-slate-400">
      Thinking...
    </div>
  </div>
)}

    </div>
  );
}