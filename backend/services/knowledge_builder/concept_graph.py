from services.llm_service import generate_llm_json

def build_concept_graph(skill: str):
    print("Reached build fnc:", skill)

    prompt = f"""
Decompose the following technology into an interview-relevant concept hierarchy.

Technology:
{skill}

Rules:
- Return ONLY valid JSON.
- Organize concepts hierarchically from beginner to advanced.
- Include architecture & performance concepts.
- Do NOT generate interview questions.

Output format:
{{
  "technology": "{skill}",
  "concepts": [
    {{
      "name": "Category Name",
      "children": [
        {{
          "name": "Subcategory Name",
          "children": ["Concept 1", "Concept 2"]
        }}
      ]
    }}
  ]
}}
"""
    system_prompt = "You are a senior software architect. Decompose technologies into hierarchical JSON trees."
    return generate_llm_json(prompt, system_prompt)