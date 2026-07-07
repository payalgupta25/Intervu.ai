from langgraph.graph import START, StateGraph

from .state import ChatState
from .nodes import chat_node


builder = StateGraph(ChatState)

builder.add_node("chat", chat_node)

builder.add_edge(START, "chat")

graph = builder.compile()