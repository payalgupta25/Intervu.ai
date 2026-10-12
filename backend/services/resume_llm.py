# backend/services/resume_llm.py
import os
import json
from dotenv import load_dotenv
from services.llm_service import generate_llm_json

load_dotenv()


import re

NON_TECHNICAL_PATTERNS = [
    r"\b(communication|verbal|written|listening)\b",
    r"\b(collaboration|teamwork|team player|team work)\b",
    r"\b(quick learner|fast learner|eager to learn|adaptab\w*|learning agility)\b",
    r"\b(public speaking|presentation|storytelling)\b",
    r"\b(problem solving|problem solver|critical thinking|analytical thinking|creative thinking)\b",
    r"\b(time management|organization skills?|multitask\w*|punctual\w*|work ethic)\b",
    r"\b(leadership|people management|decision making|negotiat\w*|conflict resolution)\b",
    r"\b(detail[- ]oriented|self[- ]motivated|hardworking|hard[- ]working)\b",
    r"\b(interpersonal|emotional intelligence|empathy|creativity)\b",
    r"\d+\+?\s*(problems?|questions?|leetcode|gfg|geeksforgeeks|contest|stars?|rating)",
    r"\b(leetcode|geeksforgeeks|gfg|codeforces|codechef|hackerrank)\b",
    r"^(solved|participated|achieved|scored|ranked|secured|experienced in|proficient in|knowledge of|familiar with|certified in)\b",
    r"\b(cricket|football|chess|gaming|music|photography|traveling|travelling|reading|dancing)\b",
]

KNOWN_TECHNICAL_SET = {
    "c", "c++", "c#", "python", "javascript", "typescript", "java", "go", "golang",
    "rust", "ruby", "php", "swift", "kotlin", "dart", "r", "scala", "perl", "lua",
    "html", "html5", "css", "css3", "sql", "bash", "shell", "powershell", "solidity",
    "dbms", "rdbms", "os", "operating systems", "operating system",
    "computer networks", "networking", "computer architecture", "coa",
    "software engineering", "data structures", "algorithms", "dsa",
    "oop", "oops", "object oriented programming", "system design",
    "react", "react.js", "reactjs", "react native", "next.js", "nextjs",
    "vue", "vue.js", "angular", "svelte", "node.js", "nodejs", "express",
    "express.js", "nestjs", "django", "flask", "fastapi", "spring",
    "spring boot", "asp.net", ".net", "laravel", "ruby on rails", "rails",
    "flutter", "tailwind", "tailwind css", "bootstrap", "redux", "graphql",
    "rest api", "rest apis", "mysql", "postgresql", "postgres", "mongodb",
    "redis", "sqlite", "oracle", "cassandra", "dynamodb", "mariadb", "firebase",
    "supabase", "git", "github", "gitlab", "docker", "kubernetes", "k8s",
    "aws", "azure", "gcp", "linux", "unix", "postman", "kafka", "rabbitmq",
    "nginx", "ci/cd", "devops", "cloud computing", "machine learning",
    "deep learning", "artificial intelligence", "ai", "ml", "nlp",
    "computer vision", "data science", "data analytics", "pandas", "numpy",
    "tensorflow", "pytorch",
}


def is_technical_skill(skill: str) -> bool:
    if not isinstance(skill, str):
        return False
    trimmed = skill.strip()
    lower = trimmed.lower()
    if len(trimmed) < 2 or len(trimmed) > 35:
        return False
    if len(trimmed.split()) > 4:
        return False
    if lower in KNOWN_TECHNICAL_SET:
        return True
    for pattern in NON_TECHNICAL_PATTERNS:
        if re.search(pattern, trimmed, re.IGNORECASE):
            return False
    return True


def generate_resume_json(resume_text: str) -> dict:
    prompt = f"""
You are an expert resume parser.

Your job is to convert ANY resume into structured JSON.

STRICT RULES:
1. Preserve ALL section names EXACTLY as they appear (e.g., Education, Experience, Projects, Achievements, Certifications, etc.).
2. Never invent sections. If a section exists, include it. If not, omit it.
3. Normalize common information when possible without hallucinating or making assumptions.
4. Extract ONLY technical skills/concepts/languages separately (STRICTLY exclude soft skills, behavioral traits, hobbies, or achievement/problem count sentences).
5. Extract technologies and developer tools separately.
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
        raw_skills = data.get("skills") or []
        if isinstance(raw_skills, list):
            data["skills"] = [s for s in raw_skills if is_technical_skill(s)]
    return data