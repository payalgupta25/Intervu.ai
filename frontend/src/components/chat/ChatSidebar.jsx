export default function ChatSidebar({

  chats,

  selectedChat,

  setSelectedChat,

  onNewChat,

}) {

  return (

    <div className="w-72 border-r border-slate-800 p-4">

        <button
            onClick={onNewChat}
            className="mb-4 w-full rounded-lg bg-blue-600 px-4 py-3 text-white hover:bg-blue-700"
        >
            + New Chat
        </button>

      <h2 className="text-xl font-semibold text-white mb-4">
        Chats
      </h2>

      <div className="space-y-2">

        {chats.map((chat) => (

          <button
            key={chat.id}
            onClick={() => setSelectedChat(chat)}
            className={`w-full rounded-lg p-3 text-left transition ${
              selectedChat?.id === chat.id
                ? "bg-blue-600 text-white"
                : "bg-slate-800 text-slate-300 hover:bg-slate-700"
            }`}
          >
            {chat.title}
          </button>

        ))}

      </div>

    </div>

  );

}