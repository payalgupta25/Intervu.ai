# backend/services/interview/nodes/evaluate_answer.py
from pydantic import BaseModel, Field
from services.chatbot.llm import interview_llm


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

    question = state.get("current_question")
    answer = state.get("candidate_answer")
    context = state.get("context")

    print("QUESTION:", question)
    print("ANSWER EXISTS:", bool(answer))
    print("==========================================\n")

    if not question:
        raise ValueError("Current question is required")

    if not answer:
        raise ValueError("Candidate answer is required")

    structured_llm = interview_llm.with_structured_output(
        AnswerEvaluation
    )

    prompt = f"""
You are evaluating a candidate's answer during a technical mock interview.

Evaluate ONLY the answer given to the current question.

Current question:
{question}

Candidate answer:
{answer}

Relevant candidate context:
{context or {}}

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

Do not require a follow-up just because the answer is imperfect.

Return only the structured evaluation.
"""

    result = structured_llm.invoke(prompt)

    return {
        "technical_accuracy": result.technical_accuracy,
        "clarity_score": result.clarity_score,
        "feedback": result.feedback,
        "should_follow_up": result.should_follow_up,
    }