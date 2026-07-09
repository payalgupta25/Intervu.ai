import { Plus, Trash2 } from "lucide-react";
import "./ChatTheme.css";

export default function ChatSidebar({
  chats,
  selectedChat,
  setSelectedChat,
  onNewChat,
  onDeleteChat,
}) {
  return (
    <div className="relative flex h-full w-72 flex-col overflow-hidden border-r border-emerald-400/10 bg-[#060a09]">
      {/* ambient glow */}
      <div className="pointer-events-none absolute -left-24 -top-24 h-64 w-64 rounded-full bg-emerald-400/10 blur-[80px]" />
      {/* faint scanline texture */}
      <div className="pointer-events-none absolute inset-0 bg-[linear-gradient(transparent_95%,rgba(52,211,153,0.5)_100%)] bg-[length:100%_3px] opacity-[0.04]" />

      <div className="relative z-10 flex h-full flex-col p-4">
        <button
          onClick={onNewChat}
          className="group relative mb-6 w-full overflow-hidden rounded-xl border border-emerald-400/30 bg-emerald-400/5 px-4 py-3 text-sm font-medium text-emerald-300 transition-all hover:border-emerald-400/60 hover:bg-emerald-400/10 hover:shadow-[0_0_20px_rgba(52,211,153,0.15)]"
        >
          <span className="relative z-10 flex items-center justify-center gap-2">
            <Plus size={16} strokeWidth={2.5} />
            New Chat
          </span>
          <span className="chat-gradient-sweep pointer-events-none absolute inset-0 bg-[linear-gradient(110deg,transparent,rgba(52,211,153,0.18),transparent)] opacity-0 transition-opacity group-hover:opacity-100" />
        </button>

        <div className="mb-3 flex items-center gap-2 px-1">
          <span className="chat-orb-glow h-1.5 w-1.5 rounded-full bg-emerald-400" />
          <h2 className="font-mono text-[11px] uppercase tracking-[0.2em] text-emerald-400/60">
            Sessions
          </h2>
        </div>

        <div className="flex-1 space-y-1.5 overflow-y-auto pr-1">
          {chats.length === 0 && (
            <p className="px-2 py-4 text-sm text-slate-600">No sessions yet</p>
          )}

          {chats.map((chat) => {
            const isActive = selectedChat?.id === chat.id;
            return (
              // key belongs on the outermost element in the map, not on children
              <div
                key={chat.id}
                onClick={() => setSelectedChat(chat)}
                className={`chat-fade-in group relative flex w-full items-center justify-between rounded-lg px-3 py-2.5 text-sm transition-all ${
                  isActive
                    ? "bg-emerald-400/10 text-emerald-300 shadow-[0_0_12px_rgba(52,211,153,0.08)]"
                    : "text-slate-400 hover:bg-white/[0.03] hover:text-slate-200"
                }`}
              >
                <span
                  className={`absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full transition-all ${
                    isActive
                      ? "bg-emerald-400"
                      : "bg-transparent group-hover:bg-emerald-400/30"
                  }`}
                />

                <button className="min-w-0 flex-1 truncate pl-2 text-left">
                  {chat.title}
                </button>

                <button
                  onClick={(e) => {
                    // stop the click from bubbling up to the row's onClick
                    e.stopPropagation();
                    onDeleteChat(chat.id);
                  }}
                  aria-label={`Delete ${chat.title}`}
                  className="ml-2 shrink-0 rounded-md p-1.5 text-slate-600 opacity-0 transition-all hover:bg-red-500/10 hover:text-red-400 group-hover:opacity-100"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
}