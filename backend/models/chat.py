from pydantic import BaseModel, Field


class MessageResponse(BaseModel):
    role: str
    content: str


class ChatResponse(BaseModel):
    chat_id: str
    user_message: MessageResponse
    assistant_message: MessageResponse


class CreateChatRequest(BaseModel):
    user_id: str = Field(..., description="Valid User UUID")


class SendMessageRequest(BaseModel):
    user_id: str = Field(..., description="Valid User UUID")
    content: str = Field(..., min_length=1, max_length=4000, description="Message content")
