# backend/services/resume_llm.py
import os
import json
from dotenv import load_dotenv
from services.llm_service import generate_llm_json

load_dotenv()


def generate_resume_json(resume_text: str) -> dict:
    prompt = f"""
You are an expert resume parser.

Your job is to convert ANY resume into structured JSON.

STRICT RULES:
1. Preserve ALL section names EXACTLY as they appear (e.g., Education, Experience, Projects, Achievements, Certifications, etc.).
2. Never invent sections. If a section exists, include it. If not, omit it.
3. Normalize common information when possible without hallucinating or making assumptions.
4. Extract skills separately.
5. Extract technologies separately.
6. Extract project names separately if possible.
7. Return ONLY valid JSON.

Output format:
{{
    "sections": {{}},
    "normalized": {{
        "education": [],
        "experience": [],
        "projects": [],
        "certifications": [],
        "achievements": []
    }},
    "skills": [],
    "technologies": [],
    "project_names": []
}}

Resume:
{resume_text}
"""
    system_prompt = "You are an expert resume parsing engine converting raw text into strict structured JSON."

    # First uses local Ollama GPU, falls back to Groq Cloud automatically
    return generate_llm_json(prompt, system_prompt)