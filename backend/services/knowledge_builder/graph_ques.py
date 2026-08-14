# import json
# import os

# from groq import Groq


# client = Groq(
#     api_key=os.getenv("GROQ_API_KEY")
# )

# def generate_section_questions(
#     technology: str,
#     section: dict
# ):

# def generate_questions(concept_graph: dict):

#     technology = concept_graph["technology"]

#     topics = flatten_concept_graph(concept_graph)

#     checklist = "\n".join(
#         f"{i+1}. {topic}"
#         for i, topic in enumerate(topics)
#     )

#     prompt = f"""
# You are a Senior Staff Engineer, FAANG Technical Interviewer and Software Architect.

# Technology:
# {technology}

# Below is the COMPLETE syllabus of interview topics.

# The list is already arranged in DFS traversal order.

# You MUST process it from top to bottom.

# DO NOT SKIP ANY ITEM.

# ----------------------------------------
# CHECKLIST
# ----------------------------------------

# {checklist}

# ----------------------------------------
# YOUR TASK
# ----------------------------------------

# Expand this syllabus into a COMPLETE interview knowledge bank.

# Treat every checklist item independently.

# Generate relevant questions , highly managed , and interview-ready.

# For EACH checklist item generate:

# 1. Definition
#     • Only if naturally applicable.
#     • "What is <topic>?"
#     • Give an interview-ready explanation.
#     • 250-350 words.

# 2. Conceptual Question
#     • Ask one common interview question.
#     • Provide a complete answer.

# 3. Comparison Question
#     • Only if naturally applicable.
#     • Examples:
#         - var vs let vs const
#         - Promise vs Callback
#         - useEffect vs useLayoutEffect
#         - SQL vs NoSQL
#     • Include answer.



# ----------------------------------------
# RULES
# ----------------------------------------

# • Cover EVERY checklist item.
# • Every checklist item must appear exactly once as a keyword.
# • Never skip an item.
# • Never merge unrelated items.
# • Never invent unrelated topics.
# • If an important interview topic is genuinely missing, append it at the end under "Additional Topics".
# • Do not repeat questions.
# • Answers should be concise, interview-ready and technically accurate.

# ----------------------------------------
# SELF CHECK
# ----------------------------------------

# Before returning:

# Verify that every checklist item has been covered.

# If any checklist item is missing,
# continue generating until all items are covered.

# ----------------------------------------
# RETURN JSON ONLY
# ----------------------------------------

# {{
#     "technology":"{technology}",
#     "definitions":[
#         {{
#             "keyword":"",
#             "definition":"",
            
#         }}
#     ]
# }}
# """

#     response = client.chat.completions.create(
#         model="llama-3.3-70b-versatile",
#         temperature=0,
#         response_format={"type": "json_object"},
#         messages=[
#             {
#                 "role": "user",
#                 "content": prompt
#             }
#         ]
#     )

#     return json.loads(
#         response.choices[0].message.content
#     )


# graph_ques.py.
# import json
# import os
# from concurrent.futures import ThreadPoolExecutor, as_completed
# from dotenv import load_dotenv
# from groq import Groq


# load_dotenv()

# client = Groq(
#     api_key=os.getenv("GROQ_API_KEY")
# )


# # -------------------------------------------------------
# # Generate one section
# # -------------------------------------------------------

# def generate_section_questions(
#     technology: str,
#     section: dict
# ):

#     graph = json.dumps(section, indent=2)

#     prompt = f"""
# You are a Senior Staff Engineer and FAANG Interviewer.

# Technology:
# {technology}

# Below is ONE section of the interview syllabus.

# Section:

# {graph}

# Your task is to completely cover THIS section only.

# For EVERY node and every leaf:

# Generate

# 1. Definition
# 2. One conceptual interview question
# 3. One comparison question (if applicable)

# Answers should be interview ready.

# Do not skip any node.

# Return ONLY JSON.

# {{
#     "definitions":[
#         {{
#             "keyword":"",
#             "definition":""
#         }}
#     ],

#     "questions":[
#         {{
#             "question":"",
#             "answer":""
#         }}
#     ]
# }}
# """

#     response = client.chat.completions.create(

#         model="llama-3.1-8b-instant",

#         temperature=0,

#         response_format={
#             "type": "json_object"
#         },

#         messages=[
#             {
#                 "role": "user",
#                 "content": prompt
#             }
#         ]
#     )

#     return json.loads(
#         response.choices[0].message.content
#     )


# # -------------------------------------------------------
# # Remove duplicates
# # -------------------------------------------------------

# def deduplicate(items, key):

#     seen = set()

#     result = []

#     for item in items:

#         value = item[key].strip().lower()

#         if value in seen:
#             continue

#         seen.add(value)

#         result.append(item)

#     return result


# # -------------------------------------------------------
# # Generate complete knowledge bank
# # -------------------------------------------------------

# def generate_questions(concept_graph: dict):


    # technology = concept_graph["technology"]

    # sections = concept_graph["concepts"]

    # questions = []

    # with ThreadPoolExecutor(max_workers=6) as executor:

    #     futures = [

    #         executor.submit(
    #             generate_section_questions,
    #             technology,
    #             section
    #         )

    #         for section in sections

    #     ]

    #     for future in as_completed(futures):

    #         result = future.result()

    #         # ----------------------------------
    #         # Convert definitions into questions
    #         # ----------------------------------

    #         for item in result.get("definitions", []):

    #             questions.append({

    #                 "question": f"What is {item['keyword']}?",

    #                 "answer": item["definition"],

    #                 "difficulty": "Fundamental"

    #             })

    #         # ----------------------------------
    #         # Normal interview questions
    #         # ----------------------------------

    #         for q in result.get("questions", []):

    #             questions.append({

    #                 "question": q["question"],

    #                 "answer": q["answer"],

    #                 "difficulty": q.get(
    #                     "difficulty",
    #                     "Intermediate"
    #                 )

    #             })

    # questions = deduplicate(
    #     questions,
    #     "question"
    # )

    # return {

    #     "technology": technology,

    #     "total_questions": len(questions),

    #     "questions": questions

    # }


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