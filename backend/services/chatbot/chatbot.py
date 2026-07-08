from datetime import datetime, timezone

from langchain_core.messages import (
    HumanMessage,
    AIMessage,
)

from config import supabase
from .graph import graph


def chat(
    user_id: str,
    chat_id: str,
    message: str,
):

    message = message.strip()

    if not message:
        raise ValueError("Message cannot be empty")

    # --------------------------------------------------
    # Save user message
    # --------------------------------------------------

    supabase.table(
        "messages"
    ).insert({
        "chat_id": chat_id,
        "role": "user",
        "content": message,
    }).execute()

    # --------------------------------------------------
    # Load complete history
    # --------------------------------------------------

    history = (
        supabase
        .table("messages")
        .select("role,content")
        .eq("chat_id", chat_id)
        .order("created_at")
        .execute()
    )

    conversation = []

    for row in history.data:

        if row["role"] == "user":

            conversation.append(
                HumanMessage(
                    content=row["content"]
                )
            )

        else:

            conversation.append(
                AIMessage(
                    content=row["content"]
                )
            )

    # --------------------------------------------------
    # Invoke LangGraph
    # --------------------------------------------------

    result = graph.invoke({

        "user_id": user_id,

        "chat_id": chat_id,

        "messages": conversation,

    })

    ai_response = result["messages"][-1].content

    # --------------------------------------------------
    # Save assistant message
    # --------------------------------------------------

    supabase.table(
        "messages"
    ).insert({
        "chat_id": chat_id,
        "role": "assistant",
        "content": ai_response,
    }).execute()

    # --------------------------------------------------
    # Auto title
    # --------------------------------------------------

    chat = (
        supabase
        .table("chats")
        .select("title")
        .eq("id", chat_id)
        .single()
        .execute()
    )

    if chat.data["title"] == "New Chat":

        title = " ".join(
            message.split()[:6]
        )[:50]

        supabase.table(
            "chats"
        ).update({
            "title": title
        }).eq(
            "id",
            chat_id
        ).execute()

    # --------------------------------------------------
    # Update timestamp
    # --------------------------------------------------

    supabase.table(
        "chats"
    ).update({
        "updated_at": datetime.now(
            timezone.utc
        ).isoformat()
    }).eq(
        "id",
        chat_id
    ).execute()

    return {
    "chat_id": chat_id,
    "user_message": {
        "role": "user",
        "content": message,
    },
    "assistant_message": {
        "role": "assistant",
        "content": ai_response,
    },
}