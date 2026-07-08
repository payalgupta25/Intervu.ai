export default function MessageBubble({ message }) {

  const isUser = message.role === "user";

  return (

    <div
      className={`flex ${
        isUser ? "justify-end" : "justify-start"
      }`}
    >

      <div
        className={`max-w-3xl rounded-xl px-4 py-3 whitespace-pre-wrap ${
          isUser
            ? "bg-blue-600 text-white"
            : "bg-slate-800 text-slate-100"
        }`}
      >
        {message.content}
      </div>

    </div>

  );

}