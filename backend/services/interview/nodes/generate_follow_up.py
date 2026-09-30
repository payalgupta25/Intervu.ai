from pydantic import BaseModel, Field
from services.chatbot.llm import interview_llm
from db.interview_sessions import append_follow_up, get_session


class FollowUpQuestion(BaseModel):
    question: str = Field(
        description="One concise follow-up interview question"
    )


def generate_follow_up_node(state):

    print("\n========== GENERATE FOLLOW-UP NODE ==========")

    session_id = state.get("session_id")
    question_id = state.get("question_id")
    parent_question_id = state.get("parent_question_id") or question_id
    question = state.get("current_question")
    answer = state.get("candidate_answer")
    context = state.get("context")

    # Fallback to DB if question, answer, or context is missing from state
    if (not question or not context or not answer) and session_id:
        try:
            session_data = get_session(session_id)
            if session_data:
                if not context:
                    context = session_data.get("context_brief")
                q_plan = session_data.get("question_plan", {})
                for q in q_plan.get("questions", []):
                    if q.get("id") == question_id:
                        if not question:
                            question = q.get("question")
                        if not answer:
                            answer = q.get("candidate_answer")
                        break
                    for fu in q.get("follow_ups", []):
                        if fu.get("id") == question_id:
                            if not question:
                                question = fu.get("question")
                            if not answer:
                                answer = fu.get("candidate_answer")
                            break
        except Exception as exc:
            print(f"Failed fallback in generate_follow_up: {exc}")

    evaluation = {
        "technical_accuracy": state.get("technical_accuracy"),
        "clarity_score": state.get("clarity_score"),
        "feedback": state.get("feedback"),
    }

    print("CURRENT QUESTION:", question)
    print("PARENT QUESTION ID:", parent_question_id)
    print("ANSWER EXISTS:", bool(answer))
    print("=============================================\n")

    if not question:
        raise ValueError("Current question is required")

    if not answer:
        raise ValueError("Candidate answer is required")

    if not question_id:
        raise ValueError("Question ID is required")
    if not session_id:
        raise ValueError("Session ID is required")

    structured_llm = interview_llm.with_structured_output(
        FollowUpQuestion
    )

    compact_context = {}
    if context:
        if isinstance(context, dict):
            if "skills" in context:
                compact_context["skills"] = context["skills"]
            if "projects" in context and isinstance(context["projects"], list):
                compact_context["projects"] = [
                    {
                        "name": p.get("name") or p.get("repo_name"),
                        "technologies": p.get("technologies"),
                    }
                    for p in context["projects"][:3]
                    if isinstance(p, dict)
                ]
            if not compact_context:
                compact_context = str(context)[:1200]
        else:
            compact_context = str(context)[:1200]

    prompt = f"""
You are conducting a realistic technical mock interview.

Generate ONE follow-up question based specifically on the
candidate's answer to the current question.

Current question:
{question}

Candidate answer:
{answer}

Evaluation:
{evaluation}

Candidate context:
{compact_context}

Rules:
- The follow-up must directly build on something in the candidate's answer.
- Probe deeper into an implementation detail, decision, trade-off,
  reasoning, or technical claim.
- Do not repeat the original question.
- Do not introduce technologies or facts not supported by the context
  or candidate's answer.
- Keep it concise and natural, like a real interviewer.
- Generate exactly ONE follow-up question.

Return ONLY a valid JSON object matching:
{{
  "question": "<one concise follow-up question string>"
}}
"""

    result = structured_llm.invoke(prompt)

    follow_up = result.question.strip()

    if not follow_up:
        raise ValueError(
            "LLM returned an empty follow-up question"
        )

    follow_up_id = f"{parent_question_id}_f1"
    follow_up_dict = {
        "id": follow_up_id,
        "question": follow_up,
    }

    # Persist before returning the follow-up to the client.
    append_follow_up(
        session_id=session_id,
        question_id=parent_question_id,
        follow_up=follow_up_dict,
    )

    return {
        "follow_up_question": follow_up,
        "current_question": follow_up,
        "question_id": follow_up_id,
        "current_question_type": "follow_up",
        "parent_question_id": parent_question_id,
        "status": "waiting_for_answer",
    }
