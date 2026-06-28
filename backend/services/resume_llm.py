import os
import json
from dotenv import load_dotenv

load_dotenv()
from groq import Groq


client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)


def generate_resume_json(
    resume_text: str
):

    prompt = f"""
You are an expert resume parser.

Your job is to convert ANY resume into structured JSON.

STRICT RULES:

1. Preserve ALL section names EXACTLY as they appear.

Examples:

Education
Experience
Projects
Achievements
Contributions
Open Source
Leadership
Hackathons
Certifications

or ANY custom section.

2. Never invent sections.

3. If a section exists, include it.
If it doesn't exist, omit it.

4. Additionally, normalize common information when possible.

5. Never hallucinate or make assumptions.

6. Extract skills separately.

7. Extract technologies separately.

8. Extract project names if possible.

9. Return ONLY valid JSON.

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

    response = client.chat.completions.create(
        model="llama-3.3-70b-versatile",

        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ],

        temperature=0,

        response_format={
            "type": "json_object"
        }
    )

    return json.loads(
        response.choices[0]
        .message
        .content
    )