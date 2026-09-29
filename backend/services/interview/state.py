# backend/services/interview/state.py

from typing import TypedDict


class InterviewState(TypedDict, total=False):

    user_id: str
    session_id: str

    domains: list[str]
    context: dict

    question_plan: dict

    # Current interview question
    question_id: str
    current_question: str

    # Candidate response
    candidate_answer: str

    # Evaluation
    technical_accuracy: float
    clarity_score: float
    filler_words_count: int
    feedback: str
    should_follow_up: bool

    # Follow-up
    follow_up_question: str

    # Interview flow
    conversation_history: list
    question_number: int
    status: str
    current_question_index: int

    current_question_type: str
    invocation_type: str
    parent_question_id: str