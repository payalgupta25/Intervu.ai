import "./Chattheme.css";
import AssistantMessageContent from "./AssistantMessageContent";

export default function MessageBubble({ message }) {
  const isUser = message.role === "user";

  return (
    <div
      className={`chat-fade-in flex items-end gap-3 ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >
      {!isUser && (
        <div className="relative mb-1 flex h-7 w-7 shrink-0 items-center justify-center rounded-full border border-emerald-400/30 bg-emerald-400/10">
          <span className="chat-orb-glow h-2 w-2 rounded-full bg-emerald-400" />
        </div>
      )}

      <div
        className={`max-w-2xl whitespace-pre-wrap rounded-2xl px-4 py-3 text-[15px] leading-relaxed ${
          isUser
            ? "rounded-br-sm bg-gradient-to-br from-emerald-400 to-emerald-500 font-medium text-slate-950 shadow-[0_4px_20px_rgba(52,211,153,0.25)]"
            : "rounded-bl-sm border border-white/[0.06] bg-white/[0.04] text-slate-200 backdrop-blur-sm"
        }`}
      >
        {isUser ? message.content : <AssistantMessageContent content={message.content} />}
      </div>
    </div>
  );
}
