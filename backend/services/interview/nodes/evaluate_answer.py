# backend/services/interview/nodes/evaluate_answer.py
from pydantic import BaseModel, Field
from services.chatbot.llm import interview_llm
from db.interview_sessions import record_answer_evaluation, get_session


class AnswerEvaluation(BaseModel):
    technical_accuracy: float = Field(
        description="Technical correctness of the candidate's answer from 0 to 10"
    )

    clarity_score: float = Field(
        description="Clarity and structure of the candidate's answer from 0 to 10"
    )

    feedback: str = Field(
        description="Short internal feedback about the candidate's answer"
    )

    should_follow_up: bool = Field(
        description="Whether a follow-up question is useful based on the answer"
    )


def evaluate_answer_node(state):

    print("\n========== EVALUATE ANSWER NODE ==========")

    session_id = state.get("session_id")
    question_id = state.get("question_id")
    question = state.get("current_question")
    answer = state.get("candidate_answer")
    context = state.get("context")

    # If question or context is missing from in-memory state, retrieve from DB
    if (not question or not context) and session_id:
        try:
            session_data = get_session(session_id)
            if session_data:
                if not context:
                    context = session_data.get("context_brief")
                if not question and question_id:
                    q_plan = session_data.get("question_plan", {})
                    for q in q_plan.get("questions", []):
                        if q.get("id") == question_id:
                            question = q.get("question")
                            break
                        for fu in q.get("follow_ups", []):
                            if fu.get("id") == question_id:
                                question = fu.get("question")
                                break
        except Exception as exc:
            print(f"Failed to fetch session fallback in evaluate_answer: {exc}")

    print("SESSION ID:", session_id)
    print("QUESTION ID:", question_id)
    print("QUESTION:", question)
    print("ANSWER EXISTS:", bool(answer))
    print("==========================================\n")

    if not question:
        raise ValueError("Current question is required")

    if not answer:
        raise ValueError("Candidate answer is required")
    if not session_id or not question_id:
        raise ValueError("Session ID and question ID are required")

    structured_llm = interview_llm.with_structured_output(
        AnswerEvaluation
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
You are evaluating a candidate's answer during a technical mock interview.

Evaluate ONLY the answer given to the current question.

Current question:
{question}

Candidate answer:
{answer}

Relevant candidate context:
{compact_context}

Evaluate:

1. Technical accuracy from 0 to 10.
2. Clarity and structure from 0 to 10.
3. Give concise internal feedback.
4. Decide whether a follow-up question would be useful.

A follow-up should be useful when:
- the answer is incomplete,
- the candidate mentions something worth probing,
- the candidate gives a vague technical explanation,
- or an important technical claim needs clarification.

Return ONLY a valid JSON object matching this exact schema:
{{
  "technical_accuracy": <float between 0 and 10>,
  "clarity_score": <float between 0 and 10>,
  "feedback": "<concise technical critique string>",
  "should_follow_up": <true or false>
}}
"""

    result = structured_llm.invoke(prompt)

    evaluation_dict = {
        "technical_accuracy": result.technical_accuracy,
        "clarity_score": result.clarity_score,
        "feedback": result.feedback,
        "should_follow_up": result.should_follow_up,
    }

    # Persist before advancing the graph so a successful API response always
    # means the answer and evaluation are safely recorded.
    record_answer_evaluation(
        session_id=session_id,
        question_id=question_id,
        answer=answer,
        evaluation=evaluation_dict,
    )

    return {
        "current_question": question,
        "candidate_answer": answer,
        "context": context,
        "technical_accuracy": result.technical_accuracy,
        "clarity_score": result.clarity_score,
        "feedback": result.feedback,
        "should_follow_up": result.should_follow_up,
    }
