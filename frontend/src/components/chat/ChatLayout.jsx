import { useEffect, useState } from "react";
import ChatSidebar from "./ChatSidebar";
import ChatMessages from "./ChatMessages";
import ChatInput from "./ChatInput";
import { getChats, getMessages, createChat, sendMessage, deleteChat } from "../../lib/chatService";

export default function ChatLayout() {
  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
    loadChats({ selectFirst: true });
  }, []);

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
  async function loadChats({ selectFirst = false } = {}) {
    try {
      const data = await getChats();
      setChats(data);

      if (selectFirst && data.length > 0) {
        setSelectedChat(data[0]);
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

    setMessages((prev) => [...prev, optimisticUserMessage]);
    setSending(true);

    try {
      const result = await sendMessage(selectedChat.id, content);

      setMessages((prev) => [
        ...prev,
        {
          id: `assistant-${Date.now()}`,
          ...result.assistant_message,
        },
      ]);

      // Refresh sidebar titles without stealing focus from the current chat
      await loadChats();
    } catch (err) {
      console.error(err);
      setMessages((prev) => prev.filter((m) => m.id !== optimisticUserMessage.id));
    } finally {
      setSending(false);
    }
  }

  return (
    <div className="flex h-screen bg-slate-950">
      <ChatSidebar
        chats={chats}
        selectedChat={selectedChat}
        setSelectedChat={setSelectedChat}
        onNewChat={handleNewChat}
        onDeleteChat={handleDeleteChat}
      />

      <div className="flex flex-1 flex-col">
        <ChatMessages messages={messages} sending={sending} />
        <ChatInput onSend={handleSend} disabled={sending} />
      </div>
    </div>
  );
}