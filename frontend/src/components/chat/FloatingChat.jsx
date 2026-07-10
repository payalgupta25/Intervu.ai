import { useState } from "react";
import { MessageCircle, X, Maximize2 } from "lucide-react";
import { useNavigate } from "react-router-dom";
import { useEffect } from "react";
import ChatMessages from "./ChatMessages";
import ChatInput from "./ChatInput";
import {
  createChat,
  getMessages,
  sendMessage,
} from "../../lib/chatService";

export default function FloatingChat() {
  const [open, setOpen] = useState(false);
  const [chatId, setChatId] = useState(null);
  const [messages, setMessages] = useState([]);
  const [sending, setSending] = useState(false);

  const navigate = useNavigate();

    useEffect(() => {
  if (open) {
    initializeChat();
  }
}, [open]);


  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="fixed bottom-6 right-6 text-2xl z-50 flex h-16 w-16 items-center cursor-pointer justify-center rounded-full bg-emerald-600 text-white shadow-2xl hover:bg-emerald-700"
      >
        {/* <MessageCircle size={30} /> */}
        🤖
      </button>
    );
  }


  async function initializeChat() {
  try {
    let id = sessionStorage.getItem("widget_chat_id");

    if (!id) {
      const chat = await createChat();

      id = chat.id;

      sessionStorage.setItem(
        "widget_chat_id",
        id
      );
    }

    setChatId(id);

    const history = await getMessages(id);

    setMessages(history);

  } catch (err) {
    console.error(err);
  }
}

async function handleSend(content) {
  if (!chatId) return;

  try {
    setSending(true);

    await sendMessage(chatId, content);

    const history = await getMessages(chatId);

    setMessages(history);

  } catch (err) {
    console.error(err);
  } finally {
    setSending(false);
  }
}

  return (
    <div className="fixed bottom-6 right-6 z-50 flex h-[650px] w-[420px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">

      <div className="flex items-center justify-between border-b border-slate-700 p-4">

        <h2 className="font-semibold text-white">
          AI Assistant
        </h2>

        <div className="flex gap-2">

          <button
            onClick={() => navigate("/chat", {
                              state: {
                                chatId,
                              },
                            })}
            className="text-slate-300 hover:text-white"
          >
            <Maximize2 size={18} />
          </button>

          <button
            onClick={() => setOpen(false)}
            className="text-slate-300 hover:text-white"
          >
            <X size={18} />
          </button>

        </div>

      </div>

        <div className="flex flex-1 flex-col overflow-hidden">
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