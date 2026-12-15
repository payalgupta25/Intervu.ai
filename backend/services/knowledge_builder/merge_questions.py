# backend/services/knowledge_builder/merge_questions.py
import hashlib


def stable_question_id(question: str) -> str:
    normalized = " ".join(question.casefold().split())
    return hashlib.sha256(normalized.encode("utf-8")).hexdigest()[:20]


def merge_question_banks(graph_bank, website_bank):
    seen = set()
    merged = []

    for source_name, bank in (
        ("graph", graph_bank or {}),
        ("website", website_bank or {}),
    ):
        for q in bank.get("questions", []):
            question = (q.get("question") or "").strip()

            if not question:
                continue

            key = question.lower()

            if key in seen:
                continue

            seen.add(key)

            merged.append({
                **q,
                "question_id": stable_question_id(question),
                "source": source_name,
            })

    return {
        "technology": (
            graph_bank.get("technology")
            or website_bank.get("technology")
        ),
        "question_count": len(merged),
        "questions": merged,
    }
