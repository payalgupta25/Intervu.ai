def serve_question_node(state):
    """
    Select the next main interview question.
    """

    question_plan = state.get("question_plan")
    current_index = state.get("current_question_index", 0)

    if not question_plan:
        raise ValueError("Question plan is missing")

    questions = question_plan.get("questions", [])

    if not questions:
        raise ValueError("No questions available")

    if current_index >= len(questions):
        return {
            "current_question": None,
            "question_id": None,
            "current_question_type": "main",
            "status": "completed",
        }

    current = questions[current_index]

    return {
        "current_question": current["question"],
        "question_id": current["id"],
        "current_question_type": "main",
        "current_question_index": current_index + 1,
        "status": "waiting_for_answer",
    }