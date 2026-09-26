# services/interview/graph.py
from langgraph.graph import (
    StateGraph,
    START,
    END,
)

from services.interview.state import InterviewState

from services.interview.nodes.build_context import (
    build_context_node
)

from services.interview.nodes.create_session import (
    create_session_node
)


def build_interview_graph():

    graph = StateGraph(
        InterviewState
    )

    # ---------------------------------------------
    # Nodes
    # ---------------------------------------------

    graph.add_node(
        "build_context",
        build_context_node
    )

    graph.add_node(
        "create_session",
        create_session_node
    )

    # ---------------------------------------------
    # Edges
    # ---------------------------------------------

    graph.add_edge(
        START,
        "build_context"
    )

    graph.add_edge(
        "build_context",
        "create_session"
    )

    graph.add_edge(
        "create_session",
        END
    )

    return graph.compile()