import { Check, LoaderCircle, CircleAlert, FileText, GitBranch, BookOpen } from "lucide-react";
import "./Chattheme.css";
import AssistantMessageContent from "./AssistantMessageContent";

export default function MessageBubble({ message, onRetry }) {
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
        className={`min-w-0 max-w-[calc(100%-2.5rem)] break-words whitespace-pre-wrap rounded-2xl px-4 py-3 text-[15px] leading-relaxed sm:max-w-2xl ${
          isUser
            ? "rounded-br-sm bg-gradient-to-br from-emerald-400 to-emerald-500 font-medium text-slate-950 shadow-[0_4px_20px_rgba(52,211,153,0.25)]"
            : "rounded-bl-sm border border-white/[0.06] bg-white/[0.04] text-slate-200 backdrop-blur-sm"
        }`}
      >
        {!isUser && (message.steps?.length > 0 || message.streaming || message.error) && (
          <div className="mb-2 min-w-48 rounded-xl border border-emerald-400/10 bg-black/20 px-3 py-2.5 text-xs">
            <div className="mb-1.5 flex items-center gap-2 font-medium text-emerald-200/90">
              {message.error ? <CircleAlert size={14} className="text-rose-300" />
                : message.streaming ? <LoaderCircle size={14} className="animate-spin text-emerald-300" />
                  : <Check size={14} className="text-emerald-300" />}
              <span>{message.error ? "Something went wrong" : message.statusMessage || "Agent activity"}</span>
            </div>
            {message.steps?.map((step) => (
              <div key={step.tool} className="mt-2 flex items-center gap-2 rounded-lg border border-emerald-300/15 bg-emerald-300/[0.06] px-2.5 py-2">
                <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-300/10 text-emerald-200">
                  {step.tool === "search_my_resume" ? <FileText size={14} />
                    : step.tool === "search_my_repository_analyses" ? <GitBranch size={14} />
                      : <BookOpen size={14} />}
                </span>
                <span className="min-w-0 flex-1">
                  <span className="block text-[9px] uppercase tracking-wider text-emerald-200/50">
                    {step.status === "completed" ? "Tool used" : "Selected tool"}
                  </span>
                  <span className="block truncate text-[11px] text-slate-200">{step.label}</span>
                </span>
                {step.status === "completed"
                  ? <Check size={14} className="shrink-0 text-emerald-400" />
                  : <LoaderCircle size={14} className="shrink-0 animate-spin text-emerald-300" />}
              </div>
            ))}
          </div>
        )}
        {isUser ? message.content : <AssistantMessageContent content={message.content} />}
        {!isUser && message.error && <div className="mt-2 text-sm text-rose-300">{message.error}</div>}
        {!isUser && message.error && message.retryContent && (
          <button onClick={() => onRetry?.(message.retryContent)}
            className="mt-2 rounded-lg border border-white/10 px-2.5 py-1 text-xs text-slate-300 hover:border-emerald-400/30 hover:text-emerald-200">
            Try again
          </button>
        )}
        {!isUser && message.statusMessage === "Generation stopped" && !message.content && (
          <div className="text-sm text-slate-400">Generation stopped.</div>
        )}
      </div>
    </div>
  );
}
