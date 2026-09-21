import time
from typing import List, Dict, Any
from fastapi import APIRouter, HTTPException, Query
from models.chat import ChatResponse, CreateChatRequest, SendMessageRequest
from config import supabase
from services.chatbot.chatbot import process_chat_message, fetch_and_validate_chat_ownership

router = APIRouter(prefix="/chat", tags=["chat"])


def execute_with_retry(query, retries=3):
    """Executes a Supabase query with retry on transient network/protocol drops."""
    for attempt in range(retries):
        try:
            return query.execute()
        except Exception as e:
            if "RemoteProtocolError" in str(type(e).__name__) or "ConnectionTerminated" in str(e):
                if attempt < retries - 1:
                    time.sleep(0.2)
                    continue
            raise e


def validate_user_id(user_id: str) -> None:
    if not user_id or user_id.strip() in ("undefined", "null", ""):
        raise HTTPException(status_code=400, detail="Valid user_id is required")


@router.post("/new")
def create_chat(payload: CreateChatRequest):
    validate_user_id(payload.user_id)
    try:
        result = supabase.table("chats").insert({
            "user_id": payload.user_id,
            "title": "New Chat",
        }).execute()
        if not result.data:
            raise RuntimeError("Database did not return the created chat")
        return result.data[0]
    except Exception as exc:
        raise HTTPException(status_code=500, detail=f"Could not create chat: {exc}")


@router.get("/messages/{chat_id}")
def get_messages(chat_id: str, user_id: str = Query(...)):
    validate_user_id(user_id)
    fetch_and_validate_chat_ownership(chat_id, user_id)

    query = (
        supabase.table("messages")
        .select("*")
        .eq("chat_id", chat_id)
        .order("created_at")
    )
    result = execute_with_retry(query)
    return result.data

@router.get("/{user_id}")
def get_chats(user_id: str):
    validate_user_id(user_id)
    result = (
        supabase.table("chats")
        .select("*")
        .eq("user_id", user_id)
        .order("updated_at", desc=True)
        .execute()
    )
    return result.data


@router.delete("/{chat_id}")
def delete_chat(chat_id: str, user_id: str = Query(...)):
    validate_user_id(user_id)
    fetch_and_validate_chat_ownership(chat_id, user_id)

    supabase.table("chats").delete().eq("id", chat_id).execute()
    return {"success": True}


@router.post("/{chat_id}/message", response_model=ChatResponse)
def send_message(chat_id: str, payload: SendMessageRequest):
    validate_user_id(payload.user_id)
    return process_chat_message(
        user_id=payload.user_id,
        chat_id=chat_id,
        message=payload.content,
    )
