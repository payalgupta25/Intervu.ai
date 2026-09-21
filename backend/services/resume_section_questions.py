"""Question generation for any non-skill resume section.

The resume parser preserves unknown headings in ``sections``. This service does
not need a fixed list of section names: it generates independent batches in
parallel and merges them into one interview-practice bank.
"""
import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from typing import Any

from services.llm_service import generate_llm_json


def _as_text(value: Any) -> str:
    if isinstance(value, str):
        return value.strip()
    return json.dumps(value, ensure_ascii=False, indent=2)


def _question_batch(section_name: str, section_content: str, count: int, batch: int) -> list[dict]:
    prompt = f"""
Create {count} distinct interview questions based only on this resume section.

Section heading: {section_name}
Section content:
{section_content}

Question set {batch}. Mix factual follow-ups, depth/probing questions, impact,
trade-offs, and behavioural questions where relevant. Do not claim facts absent
from the resume. Every answer should explain what a strong candidate response
would cover, not invent the candidate's response.

Return exactly this JSON object:
{{"questions":[{{"question":"...","answer":"...","difficulty":"Fundamental|Intermediate|Advanced"}}]}}
"""
    result = generate_llm_json(prompt, "You are an experienced interviewer creating grounded practice questions.")
    return result.get("questions", []) if isinstance(result, dict) else []


def generate_section_questions(section_name: str, section_value: Any, requested_count: int = 20) -> dict:
    count = max(10, min(int(requested_count), 50))
    content = _as_text(section_value)
    if not content:
        raise ValueError("The selected resume section is empty")

    # Four independent calls keep latency low while making duplicates less likely.
    batches = min(4, count)
    base, extra = divmod(count, batches)
    questions: list[dict] = []
    with ThreadPoolExecutor(max_workers=batches) as executor:
        futures = [
            executor.submit(_question_batch, section_name, content, base + (1 if i < extra else 0), i + 1)
            for i in range(batches)
        ]
        for future in as_completed(futures):
            questions.extend(future.result())

    deduped, seen = [], set()
    for item in questions:
        question = str(item.get("question", "")).strip()
        answer = str(item.get("answer", "")).strip()
        if question and answer and question.lower() not in seen:
            seen.add(question.lower())
            deduped.append({
                "question": question,
                "answer": answer,
                "difficulty": item.get("difficulty", "Intermediate"),
                "source": section_name,
            })
        if len(deduped) >= count:
            break

    return {"section": section_name, "total_questions": len(deduped), "questions": deduped}
