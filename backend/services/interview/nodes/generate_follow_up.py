from pydantic import BaseModel, Field
from services.chatbot.llm import interview_llm


class FollowUpQuestion(BaseModel):
    question: str = Field(
        description="One concise follow-up interview question"
    )


def generate_follow_up_node(state):

    print("\n========== GENERATE FOLLOW-UP NODE ==========")

    question = state.get("current_question")
    answer = state.get("candidate_answer")
    evaluation = {
        "technical_accuracy": state.get("technical_accuracy"),
        "clarity_score": state.get("clarity_score"),
        "feedback": state.get("feedback"),
    }
    context = state.get("context")

    print("CURRENT QUESTION:", question)
    print("ANSWER EXISTS:", bool(answer))
    print("=============================================\n")

    if not question:
        raise ValueError("Current question is required")

    if not answer:
        raise ValueError("Candidate answer is required")

    question_id = state.get("question_id")

    if not question_id:
        raise ValueError("Question ID is required")

    structured_llm = interview_llm.with_structured_output(
        FollowUpQuestion
    )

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
{context or {}}

Rules:
- The follow-up must directly build on something in the candidate's answer.
- Probe deeper into an implementation detail, decision, trade-off,
  reasoning, or technical claim.
- Do not repeat the original question.
- Do not introduce technologies or facts not supported by the context
  or candidate's answer.
- Keep it concise and natural, like a real interviewer.
- Generate exactly ONE follow-up question.

Return only the follow-up question.
"""

    result = structured_llm.invoke(prompt)

    follow_up = result.question.strip()

    if not follow_up:
        raise ValueError(
            "LLM returned an empty follow-up question"
        )


    return {
        "follow_up_question": follow_up,
        "current_question": follow_up,
        "question_id": f"{question_id}_followup_1",
        "current_question_type": "follow_up",
        "parent_question_id": question_id,
        "status": "waiting_for_answer",
    }