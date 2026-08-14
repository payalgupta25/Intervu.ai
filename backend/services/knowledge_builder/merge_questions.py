# backend/services/knowledge_builder/merge_questions.py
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