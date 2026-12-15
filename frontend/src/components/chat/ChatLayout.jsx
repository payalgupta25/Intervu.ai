import { useEffect, useState, useRef } from "react";
import { useLocation } from "react-router-dom";
import ChatSidebar from "./ChatSidebar";
import ChatMessages from "./ChatMessages";
import ChatInput from "./ChatInput";
import { Menu } from "lucide-react";
import { getChats, getMessages, createChat, streamMessage, deleteChat } from "../../lib/chatService";

export default function ChatLayout() {
  const location = useLocation();
  const requestedChatId = location.state?.chatId;
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);
  const controllerRef = useRef(null);

  useEffect(() => {
    loadChats({ selectFirst: true, chatId: requestedChatId });
  }, [requestedChatId]);

  useEffect(() => {
    if (selectedChat) {
      loadMessages(selectedChat.id);
    } else {
      setMessages([]);
    }
  }, [selectedChat]);

  // loadChats no longer forces a selection — only used to (re)sync the list.
  // Pass `{ selectFirst: true }` for the one place we actually want that
  // (initial mount), so sending a message doesn't silently reset your
  // current chat back to the top of the list.
  async function loadChats({ selectFirst = false, chatId = null } = {}) {
    try {
      let data = await getChats();
      setChats(data);

      if (selectFirst) {
        const preferredChat = chatId && data.find((chat) => chat.id === chatId);
        const firstChat = preferredChat || data[0];
        if (firstChat) {
          setSelectedChat(firstChat);
        } else {
          const newChat = await createChat();
          data = [newChat];
          setChats(data);
          setSelectedChat(newChat);
        }
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function loadMessages(chatId) {
    try {
      const data = await getMessages(chatId);
      setMessages(data);
    } catch (err) {
      console.error(err);
    }
  }

  async function handleNewChat() {
    try {
      const newChat = await createChat();
      setChats((prev) => [newChat, ...prev]);
      setSelectedChat(newChat);
      setMessages([]);
    } catch (err) {
      console.error(err);
    }
  }

  // Accepts the id of whichever chat's trash icon was clicked —
  // not necessarily the currently selected one.
  async function handleDeleteChat(chatId) {
    try {
      await deleteChat(chatId);

      const remaining = chats.filter((c) => c.id !== chatId);
      setChats(remaining);

      // Only replace selection if we just deleted the active chat
      if (selectedChat?.id === chatId) {
        setSelectedChat(remaining.length > 0 ? remaining[0] : null);
      }
    } catch (err) {
      console.error(err);
    }
  }

  async function handleSend(content) {
    if (!selectedChat) return;

    const optimisticUserMessage = {
      id: `user-${Date.now()}`,
      role: "user",
      content,
    };
    const assistantId = `assistant-${Date.now()}`;

    setMessages((prev) => [...prev, optimisticUserMessage, {
      id: assistantId, role: "assistant", content: "", steps: [],
      statusMessage: "Thinking", streaming: true,
    }]);
    setSending(true);
    const controller = new AbortController();
    controllerRef.current = controller;

    try {
      await streamMessage(selectedChat.id, content, (event) => {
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

      // Refresh sidebar titles without stealing focus from the current chat
      await loadChats();
    } catch (err) {
      console.error(err);
      setMessages((prev) => prev.map((item) => item.id === assistantId
        ? err.name === "AbortError"
          ? { ...item, streaming: false, statusMessage: "Generation stopped" }
          : { ...item, streaming: false, error: err.message, retryContent: content, statusMessage: "Could not finish" }
        : item));
    } finally {
      controllerRef.current = null;
      setSending(false);
    }
  }

  return (
    <div className="flex h-[calc(100dvh-4rem)] min-h-0 w-full overflow-hidden bg-slate-950">
      <ChatSidebar
        chats={chats}
        selectedChat={selectedChat}
        setSelectedChat={setSelectedChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
        mobileOpen={mobileSidebarOpen}
        onClose={() => setMobileSidebarOpen(false)}
        onSelectChat={(chat) => { setSelectedChat(chat); setMobileSidebarOpen(false); }}
        onNewChatAndClose={async () => { await handleNewChat(); setMobileSidebarOpen(false); }}
      />

      <div className="flex min-w-0 flex-1 flex-col">
        <header className="flex shrink-0 items-center gap-3 border-b border-emerald-400/10 bg-[#05080a] px-3 py-2 md:hidden">
          <button type="button" onClick={() => setMobileSidebarOpen(true)} aria-label="Open chat history" className="rounded-lg p-2 text-emerald-300 hover:bg-white/5">
            <Menu size={20} />
          </button>
          <span className="truncate font-mono text-xs uppercase tracking-widest text-emerald-300/70">Intervu AI</span>
        </header>
        <ChatMessages messages={messages} onRetry={handleSend} />
        <ChatInput onSend={handleSend} onCancel={() => controllerRef.current?.abort()} disabled={sending} />
      </div>
    </div>
  );
}
