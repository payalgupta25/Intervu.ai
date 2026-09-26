# db/interview_sessions.py

from config import supabase

def get_interview_domain(user_id: str):
    target_roles = get_target_roles(user_id)

    if not target_roles:
        raise ValueError("No target role available")

    return target_roles[0]

def get_target_roles(user_id: str) -> list[str]:
    result = (
        supabase
        .table("profiles")
        .select("target_roles")
        .eq("id", user_id)
        .single()
        .execute()
    )

    if not result.data:
        raise RuntimeError("Profile not found")

    target_roles = result.data.get("target_roles")

    if not target_roles:
        raise ValueError("No target roles found in profile")

    if not isinstance(target_roles, list):
        raise ValueError("Invalid target_roles format")

    return target_roles
def create_session(
    user_id: str,
    domains: list[str],
    context_brief: dict,
):
    result = (
        supabase
        .table("interview_sessions")
        .insert({
            "user_id": user_id,
            "domain": domains,
            "status": "created",
            "context_brief": context_brief,
            "total_score": None,
        })
        .execute()
    )

    if not result.data:
        raise RuntimeError(
            "Failed to create interview session"
        )

    return result.data[0]


def get_session(session_id: str):
    result = (
        supabase
        .table("interview_sessions")
        .select("*")
        .eq("id", session_id)
        .single()
        .execute()
    )

    if not result.data:
        raise RuntimeError(
            "Interview session not found"
        )

    return result.data[0]


def update_session(
    session_id: str,
    updates: dict,
):
    result = (
        supabase
        .table("interview_sessions")
        .update(updates)
        .eq("id", session_id)
        .execute()
    )

    if not result.data:
        raise RuntimeError(
            "Failed to update interview session"
        )

    return result.data[0]