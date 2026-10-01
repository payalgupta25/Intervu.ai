# db/interview_sessions.py

from config import supabase
    

def append_follow_up(
    session_id: str,
    question_id: str,
    follow_up: dict,
):
    response = (
        supabase
        .table("interview_sessions")
        .select("question_plan")
        .eq("id", session_id)
        .single()
        .execute()
    )

    session = response.data

    if not session:
        raise ValueError("Interview session not found")

    question_plan = session.get("question_plan")

    if not isinstance(question_plan, dict):
        raise ValueError("Question plan is missing")

    questions = question_plan.get("questions")

    if not isinstance(questions, list):
        raise ValueError("Invalid question plan")

    target_question = None

    for question in questions:
        if question.get("id") == question_id:
            target_question = question
            break
        for fu in question.get("follow_ups", []):
            if fu.get("id") == question_id:
                target_question = question
                break
        if target_question:
            break

    if not target_question:
        raise ValueError(
            f"Question {question_id} not found"
        )

    if "follow_ups" not in target_question:
        target_question["follow_ups"] = []

    # Update if existing ID, or append if new
    follow_up_id = follow_up.get("id")
    existing_index = None
    for idx, item in enumerate(target_question["follow_ups"]):
        if item.get("id") == follow_up_id:
            existing_index = idx
            break

    if existing_index is not None:
        target_question["follow_ups"][existing_index] = follow_up
    else:
        target_question["follow_ups"].append(follow_up)

    updated = (
        supabase
        .table("interview_sessions")
        .update({
            "question_plan": question_plan
        })
        .eq("id", session_id)
        .execute()
    )

    if not updated.data:
        raise ValueError(
            "Failed to update question plan"
        )

    return updated.data[0]


def record_answer_evaluation(
    session_id: str,
    question_id: str,
    answer: str,
    evaluation: dict,
):
    response = (
        supabase
        .table("interview_sessions")
        .select("question_plan")
        .eq("id", session_id)
        .single()
        .execute()
    )

    session = response.data
    if not session:
        raise ValueError("Interview session not found")

    question_plan = session.get("question_plan")
    if not isinstance(question_plan, dict):
        raise ValueError("Question plan is missing")

    questions = question_plan.get("questions", [])
    found = False

    for question in questions:
        if question.get("id") == question_id:
            question["candidate_answer"] = answer
            question["evaluation"] = evaluation
            found = True
            break
        for fu in question.get("follow_ups", []):
            if fu.get("id") == question_id:
                fu["candidate_answer"] = answer
                fu["evaluation"] = evaluation
                found = True
                break
        if found:
            break

    if not found:
        raise ValueError(f"Question {question_id} not found in question plan")

    # Calculate average score across evaluated questions
    scores = []
    for q in questions:
        if q.get("evaluation") and "technical_accuracy" in q["evaluation"]:
            try:
                scores.append(float(q["evaluation"]["technical_accuracy"]))
            except (ValueError, TypeError):
                pass
        for fu in q.get("follow_ups", []):
            if fu.get("evaluation") and "technical_accuracy" in fu["evaluation"]:
                try:
                    scores.append(float(fu["evaluation"]["technical_accuracy"]))
                except (ValueError, TypeError):
                    pass

    total_score = round(sum(scores) / len(scores), 2) if scores else None

    update_payload = {"question_plan": question_plan}
    if total_score is not None:
        update_payload["total_score"] = total_score

    updated = (
        supabase
        .table("interview_sessions")
        .update(update_payload)
        .eq("id", session_id)
        .execute()
    )

    if not updated.data:
        raise ValueError("Failed to save answer and evaluation")

    return updated.data[0]


def update_question_plan(
    session_id: str,
    question_plan: dict
):

    print("\n========== UPDATE QUESTION PLAN ==========")
    print("SESSION ID:", session_id)
    print("QUESTION COUNT:", len(
        question_plan.get("questions", [])
    ))
    print("==========================================\n")
    
    response = (
        supabase
        .table("interview_sessions")
        .update({
            "question_plan": question_plan
        })
        .eq("id", session_id)
        .execute()
    )

    print("DB UPDATE RESPONSE:", response.data)

    if not response.data:
        raise ValueError(
            "Interview session not found while saving question plan"
        )

    return response.data[0]

def save_question_plan(session_id: str, question_plan: dict):
    if not session_id:
        raise ValueError("session_id is required")

    if not question_plan:
        raise ValueError("question_plan is required")

    response = (
        supabase
        .table("interview_sessions")
        .update({
            "question_plan": question_plan
        })
        .eq("id", session_id)
        .execute()
    )

    if not response.data:
        raise ValueError("Failed to save question plan")

    return response.data[0]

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

    return result.data if isinstance(result.data, dict) else result.data[0]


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


def get_user_sessions(user_id: str):
    result = (
        supabase
        .table("interview_sessions")
        .select("id, domain, status, total_score, created_at, updated_at")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .execute()
    )
    return result.data or []


def get_latest_session(user_id: str):
    result = (
        supabase
        .table("interview_sessions")
        .select("*")
        .eq("user_id", user_id)
        .order("created_at", desc=True)
        .limit(1)
        .execute()
    )
    return result.data[0] if result.data else None
