// import { useState } from "react";
// import { MessageCircle, X, Maximize2 } from "lucide-react";
// import { useNavigate } from "react-router-dom";
// import { useEffect } from "react";
// import ChatMessages from "./ChatMessages";
// import ChatInput from "./ChatInput";
// import {
//   createChat,
//   getMessages,
//   sendMessage,
// } from "../../lib/chatService";

// export default function FloatingChat() {
//   const [open, setOpen] = useState(false);
//   const [chatId, setChatId] = useState(null);
//   const [messages, setMessages] = useState([]);
//   const [sending, setSending] = useState(false);

//   const navigate = useNavigate();

//     useEffect(() => {
//   if (open) {
//     initializeChat();
//   }
// }, [open]);


//   if (!open) {
//     return (
//       <button
//         onClick={() => setOpen(true)}
// className="fixed bottom-6 right-6 text-2xl z-50 flex h-16 w-16 items-center cursor-pointer justify-center rounded-full border-2 border-emerald-700 text-white shadow-[inset_0_1px_1px_rgba(255,255,255,0.15),inset_0_-2px_4px_rgba(0,0,0,0.3),0_10px_20px_-4px_rgba(6,78,59,0.6)] hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.2),inset_0_-2px_4px_rgba(0,0,0,0.35),0_16px_32px_-6px_rgba(6,78,59,0.7)] hover:-translate-y-0.5 active:translate-y-0 active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.4)] transition-all duration-200 hover:bg-emerald-700"      >
//         🤖
//       </button>
//     );
//   }


//   async function initializeChat() {
//   try {
//     let id = sessionStorage.getItem("widget_chat_id");

//     if (!id) {
//       const chat = await createChat();

//       id = chat.id;

//       sessionStorage.setItem(
//         "widget_chat_id",
//         id
//       );
//     }

//     setChatId(id);

//     const history = await getMessages(id);

//     setMessages(history);

//   } catch (err) {
//     console.error(err);
//   }
// }

// async function handleSend(content) {
//   if (!chatId) return;

//   try {
//     setSending(true);

//     await sendMessage(chatId, content);

//     const history = await getMessages(chatId);

//     setMessages(history);

//   } catch (err) {
//     console.error(err);
//   } finally {
//     setSending(false);
//   }
// }

//   return (
//     <div className="fixed bottom-6 right-6 z-50 flex h-[650px] w-[420px] flex-col overflow-hidden rounded-2xl border border-slate-700 bg-slate-900 shadow-2xl">

//       <div className="flex items-center justify-between border-b border-slate-700 p-4">

//         <h2 className="font-semibold text-white">
//           AI Assistant
//         </h2>

//         <div className="flex gap-2">

//           <button
//             onClick={() => navigate("/chat", {
//                               state: {
//                                 chatId,
//                               },
//                             })}
//             className="text-slate-300 hover:text-white"
//           >
//             <Maximize2 size={18} />
//           </button>

//           <button
//             onClick={() => setOpen(false)}
//             className="text-slate-300 hover:text-white"
//           >
//             <X size={18} />
//           </button>

//         </div>

//       </div>

//         <div className="flex flex-1 flex-col overflow-hidden">
//         <ChatMessages
//             messages={messages}
//             sending={sending}
//         />

//         <ChatInput
//             onSend={handleSend}
//             disabled={sending}
//         />
//         </div>

//     </div>
//   );
// }


import { useState, useEffect } from "react";
import { TerminalSquare, X, Maximize2, Circle } from "lucide-react";
import { useNavigate } from "react-router-dom";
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
  const [mounted, setMounted] = useState(false);

  const navigate = useNavigate();

  useEffect(() => {
    if (open) {
      initializeChat();
      // let the panel render at scale-95/opacity-0 first, then transition in
      requestAnimationFrame(() => setMounted(true));
    } else {
      setMounted(false);
    }
  }, [open]);

  async function initializeChat() {
    try {
      let id = sessionStorage.getItem("widget_chat_id");

      if (!id) {
        const chat = await createChat();
        id = chat.id;
        sessionStorage.setItem("widget_chat_id", id);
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

  if (!open) {
    return (
      <button
        onClick={() => setOpen(true)}
        className="group fixed bottom-6 right-6 z-50 flex h-16 w-16 items-center justify-center rounded-full border-2 border-emerald-600/60 bg-[#080B09] text-emerald-400 shadow-[inset_0_1px_1px_rgba(255,255,255,0.08),inset_0_-2px_4px_rgba(0,0,0,0.4),0_10px_20px_-4px_rgba(6,78,59,0.6)] hover:shadow-[inset_0_1px_1px_rgba(255,255,255,0.12),inset_0_-2px_4px_rgba(0,0,0,0.45),0_16px_32px_-6px_rgba(16,185,129,0.5)] hover:-translate-y-0.5 hover:border-emerald-400/70 active:translate-y-0 active:shadow-[inset_0_2px_4px_rgba(0,0,0,0.5)] transition-all duration-200"
      >
        <span className="absolute inset-0 rounded-full bg-emerald-400/20 animate-ping [animation-duration:2.5s]" />
        <TerminalSquare
          size={24}
          className="relative z-10 group-hover:scale-110 transition-transform duration-200"
        />
      </button>
    );
  }

  return (
    <div
      className={`fixed bottom-6 right-6 z-50 flex h-[650px] w-[420px] max-w-[calc(100vw-3rem)] flex-col overflow-hidden rounded-2xl border border-emerald-500/20 bg-[#080B09]/95 backdrop-blur-xl shadow-[0_25px_70px_-15px_rgba(0,0,0,0.7)] transition-all duration-250 ease-out ${
        mounted
          ? "opacity-100 scale-100 translate-y-0"
          : "opacity-0 scale-95 translate-y-2"
      }`}
    >
      {/* Header styled like the terminal window from the hero */}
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
      <div className="flex flex-1 flex-col overflow-hidden bg-[#050807]">
        <ChatMessages messages={messages} sending={sending} />
        <div className="border-t border-emerald-500/10 bg-white/[0.015]">
          <ChatInput onSend={handleSend} disabled={sending} />
        </div>
      </div>
    </div>
  );
}