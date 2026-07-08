from pydantic import BaseModel
from fastapi import APIRouter, HTTPException

from models.chat import ChatResponse
from config import supabase

from services.chatbot.chatbot import chat

router = APIRouter(
    prefix="/chat",
    tags=["chat"],
)


def validate_user_id(user_id: str):
    if not user_id or user_id in ("undefined", "null"):
        raise HTTPException(
            status_code=400,
            detail="Valid user_id is required",
        )


class CreateChatRequest(BaseModel):
    user_id: str


class SendMessageRequest(BaseModel):
    user_id: str
    content: str

@router.post("/new")
def create_chat(payload: CreateChatRequest):

    validate_user_id(payload.user_id)

    result = (
        supabase
        .table("chats")
        .insert({
            "user_id": payload.user_id,
            "title": "New Chat"
        })
        .execute()
    )

    return result.data[0]

@router.get("/messages/{chat_id}")
def get_messages(chat_id: str):

    result = (
        supabase
        .table("messages")
        .select("*")
        .eq("chat_id", chat_id)
        .order("created_at")
        .execute()
    )

    return result.data

@router.get("/{user_id}")
def get_chats(user_id: str):

    validate_user_id(user_id)

    result = (
        supabase
        .table("chats")
        .select("*")
        .eq("user_id", user_id)
        .order("updated_at", desc=True)
        .execute()
    )

    return result.data


@router.delete("/{chat_id}")
def delete_chat(chat_id: str):

    result = (
        supabase
        .table("chats")
        .delete()
        .eq("id", chat_id)
        .execute()
    )

    if not result.data:
        raise HTTPException(
            status_code=404,
            detail="Chat not found"
        )

    return {
        "success": True
    }


@router.post("/{chat_id}/message",response_model=ChatResponse)
def send_message(
    chat_id: str,
    payload: SendMessageRequest,
):

    validate_user_id(payload.user_id)

    if not payload.content.strip():
        raise HTTPException(
            status_code=400,
            detail="Message cannot be empty",
        )

    try:
        return chat(
            user_id=payload.user_id,
            chat_id=chat_id,
            message=payload.content,
        )
    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )