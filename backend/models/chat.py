from pydantic import BaseModel


class MessageResponse(BaseModel):
    role: str
    content: str


class ChatResponse(BaseModel):
    chat_id: str
    user_message: MessageResponse
    assistant_message: MessageResponse