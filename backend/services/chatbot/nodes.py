from langchain_core.messages import SystemMessage

from .llm import llm
from .state import ChatState
from .prompts import SYSTEM_PROMPT


def chat_node(state: ChatState):

    messages = [
        SystemMessage(content=SYSTEM_PROMPT),
        *state["messages"]
    ]

    response = llm.invoke(messages)

    return {
        "messages": [response]
    }