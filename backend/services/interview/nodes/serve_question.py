from db.interview_sessions import get_session, update_session


def serve_question_node(state):
    """
    Select the next main interview question.
    """

    question_plan = state.get("question_plan")
    session_id = state.get("session_id")
    current_index = state.get("current_question_index", 0)

    # Fallback: load question_plan from DB if missing in state
    if not question_plan and session_id:
        try:
            session = get_session(session_id)
            if session:
                question_plan = session.get("question_plan")
        except Exception as e:
            print(f"Error loading question_plan from DB in serve_question: {e}")

    if not question_plan:
        raise ValueError("Question plan is missing")

    questions = question_plan.get("questions", [])

    if not questions:
        raise ValueError("No questions available")

    if current_index >= len(questions):
        if session_id:
            update_session(session_id, {"status": "completed"})

        return {
            "current_question": None,
            "question_id": None,
            "current_question_type": "main",
            "parent_question_id": None,
            "follow_up_question": None,
            "status": "completed",
            "current_question_index": current_index,
        }

    current = questions[current_index]

    return {
        "current_question": current["question"],
        "question_id": current["id"],
        "current_question_type": "main",
        "parent_question_id": None,
        "follow_up_question": None,
        "current_question_index": current_index + 1,
        "status": "waiting_for_answer",
        "question_plan": question_plan,
    }
