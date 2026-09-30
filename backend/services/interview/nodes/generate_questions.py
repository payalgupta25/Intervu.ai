# backend/services/interview/nodes/generate_questions.py

from typing import Union
from pydantic import BaseModel, Field
from services.chatbot.llm import interview_llm
from db.interview_sessions import update_question_plan


class GeneratedQuestion(BaseModel):
    question: str = Field(
        description="A single interview question"
    )


class GeneratedQuestions(BaseModel):
    questions: list[Union[GeneratedQuestion, str]]


def generate_questions_node(state):

    
    print("\n========== GENERATE QUESTIONS NODE ==========")
    print("SESSION ID:", state.get("session_id"))
    print("DOMAINS:", state.get("domains"))
    print("CONTEXT EXISTS:", bool(state.get("context")))
    print("============================================\n")

   


    session_id = state.get("session_id")
    context = state.get("context")
    domains = state.get("domains")

    if not session_id:
        raise ValueError("session_id is required")

    if not context:
        raise ValueError("Interview context is required")

    if not domains:
        raise ValueError("Interview domains are required")

    structured_llm = interview_llm.with_structured_output(
        GeneratedQuestions
    )

    prompt = f"""
You are conducting a realistic technical mock interview.

First generate 3-5 generic interview initiator questions
to get the candidate's attention.

Then

Generate 8-10 high-quality interview questions from each section based strictly
on the candidate context provided below.

The questions should:
- Be specific to the candidate's resume and projects.
- Prefer questions about technologies the candidate actually used.
- Include project architecture, implementation decisions,
  technical trade-offs, debugging, APIs, databases and security
  where relevant.
- Avoid generic questions that are unrelated to the candidate.
- Avoid repeating the same concept.
- Make questions answerable by someone who actually worked
  on the projects.
- You may ask about the candidate's experience
- At the end generate 5-6 closing questions to wrap up the interview.
- Do not invent technologies or experience not present in the context.

Target roles:
{domains}

Candidate context:
{context}

Return ONLY a valid JSON object matching:
{{"questions": [{{"question": "..."}}]}}
"""

    result = structured_llm.invoke(prompt)

    # -----------------------------------------
    # Generate our own stable session-local IDs
    # -----------------------------------------

    questions = []

    for index, item in enumerate(result.questions, start=1):
        if isinstance(item, GeneratedQuestion):
            question = item.question.strip()
        elif isinstance(item, dict):
            question = item.get("question", "").strip()
        else:
            question = str(item).strip()

        if not question:
            continue

        questions.append({
            "id": f"q_{index:02d}",
            "question": question,
            "follow_ups": [],
        })

    if not questions:
        raise ValueError(
            "LLM returned no valid interview questions"
        )

    question_plan = {
        "questions": questions
    }

    # -----------------------------------------
    # Save to interview_sessions
    # -----------------------------------------

    update_question_plan(
        session_id=session_id,
        question_plan=question_plan
    )

    return {
        "session_id": session_id,
        "question_plan": question_plan
    }