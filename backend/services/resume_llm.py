# backend/services/resume_llm.py
import os
import json
from dotenv import load_dotenv
from services.llm_service import generate_llm_json

load_dotenv()


from services.resume_skills import extract_resume_skills


def generate_resume_json(resume_text: str) -> dict:
    prompt = f"""
You are an expert resume parser.

Your job is to convert ANY resume into structured JSON.

STRICT RULES:
1. Preserve ALL section names EXACTLY as they appear (e.g., Education, Experience, Projects, Achievements, Certifications, etc.).
2. Never invent sections. If a section exists, include it. If not, omit it.
3. Normalize common information when possible without hallucinating or making assumptions.
4. Extract ONLY technical skills/concepts/languages separately (STRICTLY exclude soft skills, behavioral traits, hobbies, or achievement/problem count sentences).
5. Consolidate ALL technical skill headings into ONE top-level skills array: Skill, Skills, Technical Skills, Languages, Programming Languages, Tech Stack, Technology Stack, Tools, Frameworks, Libraries, Databases, Technical Expertise, Technical Proficiencies, Core Competencies, and equivalent/custom headings. Flatten nested language/framework/tool groups into individual skill names and deduplicate case-insensitively. Never make separate practice categories for these aliases. Preserve original headings and content in sections. Only extract skills actually present in the resume; exclude spoken languages and soft skills from technical skills.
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
    system_prompt = "You are an expert resume parsing engine converting raw text into strict structured JSON containing only technical skills and concepts."

    # First uses local Ollama GPU, falls back to Groq Cloud automatically
    data = generate_llm_json(prompt, system_prompt)
    if isinstance(data, dict):
        data["skills"] = extract_resume_skills(data)
    return data
