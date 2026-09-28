# backend/services/interview/state.py
from typing import TypedDict

class InterviewState(TypedDict, total=False):
    user_id: str
    session_id: str

    domains: list[str]

    context: dict
    question_plan: dict

    current_question_index: int
    current_question: str
    candidate_answer: str

    technical_accuracy: float
    clarity_score: float
    filler_words_count: int
    feedback: str

    conversation_history: list
    question_number: int
    should_follow_up: bool
    status: str