import { useState, useEffect, useRef } from "react";
import { Terminal, X, Maximize2, Circle } from "lucide-react";
import { useNavigate } from "react-router-dom";
import ChatMessages from "./ChatMessages";
import ChatInput from "./ChatInput";
import {
  createChat,
  getMessages,
  getWidgetChatStorageKey,
  streamMessage,
} from "../../lib/chatService";

export default function FloatingChat() {
  const [open, setOpen] = useState(false);
  const [chatId, setChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [mounted, setMounted] = useState(false);
  const controllerRef = useRef(null);

  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      initializeChat();
      requestAnimationFrame(() => setMounted(true));
    } else {
      setMounted(false);
    }
  }, [open]);

  async function initializeChat() {
    try {
      const storageKey = await getWidgetChatStorageKey();
      let id = sessionStorage.getItem(storageKey);

      if (!id) {
        const chat = await createChat();
        id = chat.id;
        sessionStorage.setItem(storageKey, id);
      }

      setChatId(id);

      const history = await getMessages(id);
      setMessages(history);
    } catch (err) {
      console.error("Error initializing widget chat:", err);
    }
  }

  async function handleSend(content) {
    let currentChatId = chatId;

    // Fallback: create chat if session storage / initial fetch was missed
    if (!currentChatId) {
      try {
        const chat = await createChat();
        currentChatId = chat.id;
        setChatId(currentChatId);
        sessionStorage.setItem(await getWidgetChatStorageKey(), currentChatId);
      } catch (err) {
        console.error("Failed to create chat:", err);
        return;
      }
    }

    const optimisticUserMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
    };
    const assistantId = `assistant-${Date.now()}`;

    // 1. Instantly render user message on screen
    setMessages((prev) => [...prev, optimisticUserMessage, {
      id: assistantId, role: "assistant", content: "", steps: [],
      statusMessage: "Thinking", streaming: true,
    }]);
    setSending(true);
    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      await streamMessage(currentChatId, content, (event) => {
        setMessages((prev) => prev.map((item) => {
          if (item.id !== assistantId) return item;
          if (event.type === "status") return { ...item, statusMessage: event.message };
          if (event.type === "step") {
            const steps = item.steps.filter((step) => step.tool !== event.tool);
            return { ...item, steps: [...steps, event] };
          }
          if (event.type === "token") return { ...item, content: item.content + event.text };
          if (event.type === "complete") return { ...item, content: event.answer, streaming: false, statusMessage: "Done" };
          return item;
        }));
      }, controller.signal);
    } catch (err) {
      if (err.name === "AbortError") {
        setMessages((prev) => prev.map((item) => item.id === assistantId
          ? { ...item, streaming: false, statusMessage: "Generation stopped" } : item));
      } else {
        console.error("Failed to send message:", err);
        setMessages((prev) => prev.map((item) => item.id === assistantId
          ? { ...item, streaming: false, error: err.message, retryContent: content, statusMessage: "Could not finish" } : item));
      }
    } finally {
      controllerRef.current = null;
      setSending(false);
    }
  }

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="group fixed bottom-4 right-4 z-50 flex h-14 w-14 items-center justify-center rounded-2xl border-2 border-emerald-600/60 bg-[#080B09] text-emerald-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),inset_0_-2px_4px_rgba(0,0,0,0.4),0_10px_20px_-4px_rgba(6,78,59,0.6)] transition-all duration-200 hover:-translate-y-0.5 hover:border-emerald-400/70 hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),inset_0_-2px_4px_rgba(0,0,0,0.45),0_16px_32px_-6px_rgba(16,185,129,0.5)] active:translate-y-0 active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] sm:bottom-6 sm:right-6 sm:h-16 sm:w-16"
      >
        <span className="absolute inset-0 rounded-2xl bg-emerald-400/20 animate-ping [animation-duration:2.5s]" />
        <Terminal
          size={36}
          className="relative z-10 group-hover:scale-110 transition-transform duration-200"
        />
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-3 right-3 z-50 flex min-h-0 flex-col overflow-hidden rounded-2xl border border-emerald-500/20 bg-[#080B09]/95 backdrop-blur-xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.7)] transition-all duration-250 ease-out sm:bottom-6 sm:right-6 ${
        mounted
          ? "opacity-100 scale-100 translate-y-0"
          : "opacity-0 scale-95 translate-y-2"
      }`}
      style={{
        height: "min(650px, calc(100dvh - 1.5rem))",
        width: "min(420px, calc(100vw - 1.5rem))",
      }}
    >
      {/* Header */}
      <div className="relative flex items-center justify-between border-b border-emerald-500/10 bg-white/[0.02] px-4 py-3.5 shrink-0">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2.5 h-2.5 rounded-full bg-red-500/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-amber-400/70" />
            <span className="w-2.5 h-2.5 rounded-full bg-emerald-500/70" />
          </div>
          <div className="flex items-center gap-1.5 pl-1">
            <span className="font-mono text-sm text-zinc-200">intervu_bot</span>
            <span className="flex items-center gap-1 text-[10px] font-mono text-emerald-400/80">
              <Circle size={6} className="fill-emerald-400 text-emerald-400" />
              online
            </span>
          </div>
        </div>

        <div className="flex items-center gap-1">
          <button
            onClick={() =>
              navigate("/chat", { state: { chatId } })
            }
            className="p-1.5 rounded-lg text-zinc-500 hover:text-emerald-400 hover:bg-emerald-500/10 transition-colors duration-150"
            title="Open full view"
          >
            <Maximize2 size={16} />
          </button>

          <button
            onClick={() => setOpen(false)}
            className="p-1.5 rounded-lg text-zinc-500 hover:text-red-400 hover:bg-red-500/10 transition-colors duration-150"
            title="Close"
          >
            <X size={16} />
          </button>
        </div>
      </div>

      {/* Body */}
      <div className="flex min-h-0 flex-1 flex-col overflow-hidden bg-[#050807]">
        <ChatMessages messages={messages} onRetry={handleSend} />
        <div className="border-t border-emerald-500/10 bg-white/[0.015]">
          <ChatInput onSend={handleSend} onCancel={() => controllerRef.current?.abort()} disabled={sending} />
        </div>
      </div>
    </div>
  );
}
