import { useEffect, useState } from "react";
import ChatSidebar from "./ChatSidebar";
import ChatMessages from "./ChatMessages";
import ChatInput from "./ChatInput";
import { getChats, getMessages , createChat, sendMessage} from "../../lib/chatService";

export default function ChatLayout() {

  const [chats, setChats] = useState([]);
  const [selectedChat, setSelectedChat] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);

  useEffect(() => {
      loadChats();
    }, []);
  
    useEffect(() => {
    if (selectedChat) {
      loadMessages(selectedChat.id);
    } else {
      setMessages([]);
    }
  }, [selectedChat]);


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

  async function loadMessages(chatId) {
  try {
    const data = await getMessages(chatId);

    setMessages(data);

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

  // Show user's message immediately
  setMessages((prev) => [...prev, optimisticUserMessage]);

  setSending(true);

  try {
    const result = await sendMessage(
      selectedChat.id,
      content
    );

    setMessages((prev) => [
      ...prev,
      {
        id: `assistant-${Date.now()}`,
        ...result.assistant_message,
      },
    ]);

    // Refresh sidebar because title may change
    await loadChats();

  } catch (err) {
    console.error(err);

    // Optional: remove optimistic message on failure
    setMessages((prev) =>
      prev.filter((m) => m.id !== optimisticUserMessage.id)
    );

  } finally {
    setSending(false);
  }
}

  async function loadChats() {
    try {
      const data = await getChats();

      setChats(data);

      if (data.length > 0) {
        setSelectedChat(data[0]);
      }

    } catch (err) {
      console.error(err);
    }
  }

  return (
    <div className="flex h-screen bg-slate-950">

      <ChatSidebar
        chats={chats}
        selectedChat={selectedChat}
        setSelectedChat={setSelectedChat}
        onNewChat={handleNewChat}
      />

      <div className="flex flex-1 flex-col">

        <ChatMessages
          messages={messages}
          sending={sending}
        />

        <ChatInput
          onSend={handleSend}
          disabled={sending}
        />

      </div>

    </div>
  );
}