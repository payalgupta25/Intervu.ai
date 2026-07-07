from typing import Annotated, TypedDict

from langgraph.graph.message import add_messages
from langchain_core.messages import BaseMessage


class ChatState(TypedDict):
    user_id: str
    chat_id: str

    messages: Annotated[
        list[BaseMessage],
        add_messages
    ]