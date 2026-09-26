# services/interview/nodes/build_context.py

from services.interview.context_builder import (
    build_interview_context_brief
)
from db.interview_sessions import get_target_roles


def build_context_node(state):
    user_id = state.get("user_id")

    if not user_id:
        raise ValueError("user_id is required")

    # Get target roles from profile
    domains = get_target_roles(user_id)

    if not domains:
        raise ValueError("No target roles found")

    # Build resume + repository context
    context = build_interview_context_brief(user_id)

    if not context:
        raise ValueError("Unable to build interview context")

    return {
        "context": context,
        "domains": domains,
    }