
import json
from concurrent.futures import ThreadPoolExecutor, as_completed
from services.llm_service import generate_llm_json


def generate_section_questions(technology: str, section: dict):
    graph = json.dumps(section, indent=2)

    prompt = f"""
Technology: {technology}
Section: {graph}

Cover THIS section completely. Generate definitions and concept interview questions.
Return ONLY valid JSON format:
{{
    "definitions": [
        {{"keyword": "Name", "definition": "Explanation"}}
    ],
    "questions": [
        {{"question": "Interview Question?", "answer": "Detailed answer", "difficulty": "Intermediate"}}
    ]
}}
"""
    system_prompt = "You are a Senior Staff Engineer and FAANG Interviewer."
    return generate_llm_json(prompt, system_prompt)


def deduplicate(items, key):
    seen = set()
    result = []
    for item in items:
        value = item[key].strip().lower()
        if value in seen:
            continue
        seen.add(value)
        result.append(item)
    return result


def generate_questions(concept_graph: dict):
    technology = concept_graph.get("technology", "General Tech")
    sections = concept_graph.get("concepts", [])
    questions = []

    # Reduced max_workers from 6 to 2 for cleaner thread pacing
    with ThreadPoolExecutor(max_workers=2) as executor:
        futures = [
            executor.submit(generate_section_questions, technology, section)
            for section in sections
        ]

        for future in as_completed(futures):
            try:
                result = future.result()
                for item in result.get("definitions", []):
                    questions.append({
                        "question": f"What is {item['keyword']}?",
                        "answer": item["definition"],
                        "difficulty": "Fundamental"
                    })
                for q in result.get("questions", []):
                    questions.append({
                        "question": q["question"],
                        "answer": q["answer"],
                        "difficulty": q.get("difficulty", "Intermediate")
                    })
            except Exception as e:
                print(f"Error processing section: {e}")

    questions = deduplicate(questions, "question")

    return {
        "technology": technology,
        "total_questions": len(questions),
        "questions": questions
    }