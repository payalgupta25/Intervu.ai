# services/interview/graph.py
from langgraph.graph import (
    StateGraph,
    START,
    END,
)

from langgraph.types import Command

from langgraph.checkpoint.memory import InMemorySaver

from services.interview.state import InterviewState

from services.interview.nodes.build_context import (
    build_context_node
)

from services.interview.nodes.create_session import (
    create_session_node
)

from services.interview.nodes.generate_questions import (
    generate_questions_node
)

from services.interview.nodes.serve_question import (
    serve_question_node
)

from services.interview.nodes.evaluate_answer import (
    evaluate_answer_node
)

from services.interview.nodes.generate_follow_up import (
    generate_follow_up_node
)

checkpointer = InMemorySaver()
def route_after_evaluation(state):
    current_type = state.get("current_question_type")
    qid = str(state.get("question_id", ""))
    is_follow_up = (current_type == "follow_up") or ("_f" in qid) or ("_followup" in qid)

    # Only follow up if suggested by evaluation AND this was not already a follow-up
    if state.get("should_follow_up") and not is_follow_up:
        return "follow_up"

    return "next_question"

def route_initial_flow(state):
    if state.get("invocation_type") == "answer":
        return "evaluate"

    return "start"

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

    graph.add_node(
        "generate_questions",
        generate_questions_node
    )

    graph.add_node("serve_question", serve_question_node)
    graph.add_node("evaluate_answer", evaluate_answer_node)
    graph.add_node("generate_follow_up", generate_follow_up_node)


    # ---------------------------------------------
    # Edges
    # ---------------------------------------------

    graph.add_conditional_edges(
        START,
        route_initial_flow,
        {
            "start": "build_context",
            "evaluate": "evaluate_answer",
        },
    )

    graph.add_edge(
        "build_context",
        "create_session"
    )

    graph.add_edge(
        "create_session",
        "generate_questions"
    )

    graph.add_edge(
        "generate_questions",
        "serve_question"
    )


    graph.add_conditional_edges(
        "evaluate_answer",
        route_after_evaluation,
        {
            "follow_up": "generate_follow_up",
            "next_question": "serve_question",
        },
    )

    graph.add_edge(
        "generate_follow_up",
        END
    )

    graph.add_edge(
        "serve_question",
        END
    )

    return graph.compile(checkpointer=checkpointer)