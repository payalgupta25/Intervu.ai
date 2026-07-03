import os
import json
from typing import List, Dict

from dotenv import load_dotenv
from groq import Groq


load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)


MIN_QUESTIONS = 70
MAX_QUESTIONS = 100


def _build_prompt(
    parsed_json: dict,
    min_q: int,
    max_q: int,
) -> str:
    return f"""
You are an expert technical interviewer preparing a candidate for real interviews.

You are given a structured JSON extracted from the candidate's resume.

IMPORTANT RULES:

- Use ONLY information present in this JSON.
- Never invent skills, projects, technologies, or experience.
- Questions must be interview-quality.
- Prefer scenario-based and project-based questions.
- Avoid trivial definition questions whenever possible.
- Answers should sound natural when spoken aloud.
- Never repeat the same concept multiple times.
- Return between {min_q} and {max_q} UNIQUE questions.

TASK:

1. Generate between {min_q} and {max_q} interview questions.

2. Group questions into categories derived from the resume.

Examples:

- Based on skills mentioned in json , for each skill you can ask what is it used for
- You may ask for every other skill , you can ask something like "Why did you use this only why not {"here have any famous alt skill to that"} any alternate of that skill"
- You can go in detail for each skill , for example if skill is Langchain , only if its written in resume , you can ask which models they have used , for what purpose"

- Discuss all sections one by one in detail , start from broader perspective then go deep if you feel like 

- ask questions from sections like achievements, responsibilities , or any other related section as "What was you major role, takeaways etc" questions like this 

- From Projects Section , ask questions from each of the projects , extract all features ask
    - Tell me about this feature 
    - Why used this tool for this feature
    - discuss projects deeply

- For work experience section , ask what was the type of experience , what was the contribution 
- in the end , you may ask question based on recent tools and technologies , like "Do you know {"New tech being used today like ML, agents , etc"}"



Only use categories that actually exist in the resume.

3. Each question must include:

- category
- question
- answer (3–5 sentences)
- difficulty (Easy, Medium, Hard)
- source (skill/project name)

4. Maintain a balanced difficulty distribution.

5. Return ONLY valid JSON.

OUTPUT FORMAT:

{{
    "questions": [
        {{
            "category": "string",
            "question": "string",
            "answer": "string",
            "difficulty": "Easy",
            "source": "string"
        }}
    ]
}}

Resume JSON:

{json.dumps(parsed_json)}
"""


def _call_llm(prompt: str) -> List[Dict]:

    try:

        response = client.chat.completions.create(
            model="llama-3.3-70b-versatile",
            messages=[
                {
                    "role": "user",
                    "content": prompt,
                }
            ],
            temperature=0.2,
            response_format={"type": "json_object"},
        )

        content = response.choices[0].message.content

        data = json.loads(content)

        return data.get("questions", [])

    except json.JSONDecodeError:
        raise Exception("Groq returned invalid JSON")

    except Exception as e:
        raise Exception(f"Question generation failed: {str(e)}")
    


def _remove_duplicates(
    questions: List[Dict],
) -> List[Dict]:

    seen = set()
    unique_questions = []

    for q in questions:

        question_text = (
            q.get("question", "")
            .strip()
            .lower()
        )

        if not question_text:
            continue

        if question_text in seen:
            continue

        seen.add(question_text)
        unique_questions.append(q)

    return unique_questions


def generate_questions_from_resume(
    parsed_json: dict,
    min_q: int = MIN_QUESTIONS,
    max_q: int = MAX_QUESTIONS,
) -> List[Dict]:
    """
    Generates interview questions from
    a parsed resume JSON.
    """

    prompt = _build_prompt(
        parsed_json,
        min_q,
        max_q,
    )

    questions = _call_llm(prompt)

    questions = _remove_duplicates(questions)

    if len(questions) < min_q:

        remaining = min_q - len(questions)

        existing_questions = [
            q["question"]
            for q in questions
        ]

        topup_prompt = (
            _build_prompt(
                parsed_json,
                remaining,
                remaining + 10,
            )
            + "\n\nDO NOT REPEAT THESE QUESTIONS:\n"
            + json.dumps(existing_questions)
        )

        extra_questions = _call_llm(topup_prompt)

        questions.extend(extra_questions)

        questions = _remove_duplicates(questions)

    if len(questions) > max_q:
        questions = questions[:max_q]

    return questions