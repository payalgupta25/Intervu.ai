# services/interview/nodes/create_session.py
from db.interview_sessions import create_session

def create_session_node(state):
    user_id = state.get("user_id")
    domains = state.get("domains")
    context = state.get("context")

    if not user_id:
        raise ValueError("user_id is required")

    if not domains:
        raise ValueError("target roles are required")

    if not context:
        raise ValueError("Interview context is missing")

    session = create_session(
        user_id=user_id,
        domains=domains,
        context_brief=context,
    )

    return {
        "session_id": session["id"],
        "status": "created",
    }