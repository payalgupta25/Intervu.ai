from datetime import datetime, timezone
from typing import List, Dict, Any
from fastapi import HTTPException
from config import supabase
from .llm import generate_chat_reply
from .prompts import SYSTEM_PROMPT
from .knowledge import build_chat_knowledge_context, resolve_fast_answer

MAX_CONTEXT_MESSAGES = 10


def fetch_and_validate_chat_ownership(chat_id: str, user_id: str) -> Dict[str, Any]:
    """Ensures chat exists and belongs to the specified user."""
    try:
        res = (
            supabase.table("chats")
            .select("*")
            .eq("id", chat_id)
            .eq("user_id", user_id)
            .execute()
        )
        if not res.data or len(res.data) == 0:
            raise HTTPException(status_code=404, detail="Chat not found or access denied")
        return res.data[0]
    except Exception as e:
        if isinstance(e, HTTPException):
            raise e
        raise HTTPException(status_code=500, detail=f"Database lookup error: {str(e)}")


def process_chat_message(user_id: str, chat_id: str, message: str) -> Dict[str, Any]:
    cleaned_message = message.strip()
    if not cleaned_message:
        raise HTTPException(status_code=400, detail="Message cannot be empty")

    # 1. Validate Ownership
    chat_record = fetch_and_validate_chat_ownership(chat_id, user_id)

    # Use the database-owned chat record as the context scope, never a client-selected
    # user ID for data retrieval.
    context_user_id = str(chat_record["user_id"])

    # 2. Insert User Message
    supabase.table("messages").insert({
        "chat_id": chat_id,
        "role": "user",
        "content": cleaned_message,
    }).execute()

    # 3. Fetch Recent Context Window
    history_res = (
        supabase.table("messages")
        .select("role, content")
        .eq("chat_id", chat_id)
        .order("created_at", desc=True)
        .limit(MAX_CONTEXT_MESSAGES)
        .execute()
    )

    # Reverse to chronological order
    raw_history = list(reversed(history_res.data or []))

    # Answer saved-repository inventory from the user's rows directly. Product facts are
    # retrieved from the checked-in codebase PDF and answered with the relevant passages.
    ai_response = resolve_fast_answer(context_user_id, cleaned_message)
    if ai_response is None:
        knowledge_context = build_chat_knowledge_context(context_user_id, cleaned_message)
        formatted_messages = [{
            "role": "system",
            "content": SYSTEM_PROMPT + "\n\n" + knowledge_context +
            "\n\nAnswer the latest user message only. Keep the answer to one or two sentences by "
            "default. Give numbered steps only for a how-to request, and only enough steps "
            "to complete that task. Do not explain implementation unless asked. Treat the "
            "supplied user records as authoritative; do not direct the user to inspect data "
            "that is already present in those records. Never claim a feature or page absent "
            "from the supplied product reference. The reference says the codebase has no "
            "in-app payment/subscription flow; do not invent prices or paid access.",
        }]
        for row in raw_history:
            formatted_messages.append({
                "role": "assistant" if row["role"] == "assistant" else "user",
                "content": row["content"],
            })
        try:
            ai_response = generate_chat_reply(formatted_messages)
        except Exception as e:
            raise HTTPException(status_code=500, detail=f"LLM Generation Error: {str(e)}")

    # 5. Save Assistant Response
    supabase.table("messages").insert({
        "chat_id": chat_id,
        "role": "assistant",
        "content": ai_response,
    }).execute()

    # 6. Update Chat Metadata (Title + Timestamp)
    update_payload: Dict[str, Any] = {
        "updated_at": datetime.now(timezone.utc).isoformat()
    }

    if chat_record.get("title") == "New Chat":
        update_payload["title"] = " ".join(cleaned_message.split()[:6])[:50]

    supabase.table("chats").update(update_payload).eq("id", chat_id).execute()

    return {
        "chat_id": chat_id,
        "user_message": {"role": "user", "content": cleaned_message},
        "assistant_message": {"role": "assistant", "content": ai_response},
    }
