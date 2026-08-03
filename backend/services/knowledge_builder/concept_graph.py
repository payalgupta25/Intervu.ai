import json
import os
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)

def build_concept_graph(skill: str):
    print("reached build fnc",skill)

    prompt = f"""
You are a senior software engineer and interviewer.

Your task is NOT to generate interview questions.

Your task is to decompose a technology into every interview-relevant concept.

Technology:
{skill}

Rules:

- Return ONLY valid JSON.
- Organize concepts hierarchically.
- Cover beginner to advanced.
- Include modern concepts.
- Include architecture concepts.
- Include performance concepts where applicable.
- Do NOT explain anything.
- Do NOT generate questions.

Output format:

{{
  "technology": "",
  "concepts": [
    {{
      "name": "",
      "children": [
        {{
          "name": "",
          "children": [
            ""
          ]
        }}
      ]
    }}
  ]
}}
"""

    response = client.chat.completions.create(
        model="llama-3.1-8b-instant",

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

    return json.loads(response.choices[0].message.content)