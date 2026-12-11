# import json
# import os

# import requests
# import trafilatura

# from groq import Groq


# client = Groq(
#     api_key=os.getenv("GROQ_API_KEY")
# )

# HEADERS = {
#     "User-Agent": "IntervuBot/1.0"
# }

# CHUNK_SIZE = 3500


# def split_text(text: str, size: int = CHUNK_SIZE):

#     chunks = []

#     start = 0

#     while start < len(text):

#         end = start + size

#         if end < len(text):

#             split = text.rfind("\n", start, end)

#             if split != -1:
#                 end = split

#         chunks.append(text[start:end])

#         start = end

#     return chunks


# def extract_chunk(chunk: str):

#     prompt = f"""
# You are an expert technical interviewer.

# Extract ONLY interview questions and their answers from the article below.

# Rules:

# - Return ONLY JSON.
# - Ignore interviews experiences.
# - Ignore advertisements.
# - Ignore navigation.
# - Ignore repeated questions.
# - Do NOT invent anything.
# - If no questions exist return:

# {{
#     "questions":[]
# }}

# Output:

# {{
#     "questions":[
#         {{
#             "question":"",
#             "answer":""
#         }}
#     ]
# }}

# Article:

# {chunk}
# """

#     response = client.chat.completions.create(

#         model="llama-3.3-70b-versatile",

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


# def deduplicate_questions(questions):

#     seen = set()

#     final = []

#     for q in questions:

#         key = q["question"].strip().lower()

#         if key in seen:
#             continue

#         seen.add(key)

#         final.append(q)

#     return final


# def extract_interview_questions(source: dict):

#     url = source["url"]

#     response = requests.get(
#         url,
#         headers=HEADERS,
#         timeout=30
#     )

#     response.raise_for_status()

#     article = trafilatura.extract(
#         response.text,
#         include_links=False,
#         include_tables=False,
#         include_images=False,
#         include_comments=False,
#     )

#     if not article:
#         raise Exception("Could not extract article.")

#     chunks = split_text(article)

#     all_questions = []

#     print(f"Processing {len(chunks)} chunks...")

#     for i, chunk in enumerate(chunks):

#         print(f"Chunk {i+1}/{len(chunks)}")

#         try:

#             result = extract_chunk(chunk)

#             all_questions.extend(
#                 result.get("questions", [])
#             )

#         except Exception as e:

#             print("Chunk failed:", e)

#     all_questions = deduplicate_questions(
#         all_questions
#     )

#     return {

#         "technology": source["title"],

#         "source": url,

#         "questions": all_questions

#     }


# # import requests
# # from bs4 import BeautifulSoup, Tag


# # HEADERS = {
# #     "User-Agent": (
# #         "Mozilla/5.0 (Windows NT 10.0; Win64; x64) "
# #         "AppleWebKit/537.36 (KHTML, like Gecko) "
# #         "Chrome/138.0.0.0 Safari/537.36"
# #     )
# # }


# # def parse_geeksforgeeks(soup: BeautifulSoup):

# #     questions = []

# #     headings = soup.find_all(["h2", "h3"])

# #     for heading in headings:

# #         title = heading.get_text(" ", strip=True)

# #         if len(title) < 8:
# #             continue

# #         # Skip obvious non-question sections
# #         if any(skip in title.lower() for skip in [
# #             "table of contents",
# #             "prerequisite",
# #             "conclusion",
# #             "summary",
# #             "faq"
# #         ]):
# #             continue

# #         answer_parts = []

# #         node = heading.next_sibling

# #         while node:

# #             if isinstance(node, Tag):

# #                 if node.name in ["h2", "h3"]:
# #                     break

# #                 if node.name in ["p", "li"]:

# #                     text = node.get_text(" ", strip=True)

# #                     if text:
# #                         answer_parts.append(text)

# #                 elif node.name == "pre":

# #                     code = node.get_text("\n", strip=True)

# #                     if code:
# #                         answer_parts.append(code)

# #                 elif node.name in ["ul", "ol"]:

# #                     for li in node.find_all("li"):

# #                         text = li.get_text(" ", strip=True)

# #                         if text:
# #                             answer_parts.append(text)

# #             node = node.next_sibling

# #         answer = "\n".join(answer_parts).strip()

# #         if len(answer) < 20:
# #             continue

# #         questions.append({
# #             "question": title,
# #             "answer": answer
# #         })

# #     return questions


# # def extract_interview_questions(source: dict):

# #     url = source["url"]

# #     response = requests.get(
# #         url,
# #         headers=HEADERS,
# #         timeout=30
# #     )

# #     response.raise_for_status()

# #     soup = BeautifulSoup(
# #         response.text,
# #         "html.parser"
# #     )

# #     url_lower = url.lower()

# #     if "geeksforgeeks.org" in url_lower:

# #         questions = parse_geeksforgeeks(soup)

# #     else:

# #         raise Exception(
# #             "Parser not implemented for this website."
# #         )

# #     return {

# #         "technology": source["title"],

# #         "source": url,

# #         "questions": questions

# #     }


# backend/services/knowledge_builder/interview_ques.py
from concurrent.futures import ThreadPoolExecutor
import json
import os
import requests
import trafilatura
from dotenv import load_dotenv

from services.llm_service import generate_llm_json

load_dotenv()

HEADERS = {
    "User-Agent": "IntervuBot/1.0"
}

# INCREASED CHUNK SIZE TO REDUCE API CALLS FROM 10 TO 2 (SPEEDUP x5)
CHUNK_SIZE = 12000 


def split_text(text: str):
    paragraphs = text.split("\n")
    chunks = []
    current = ""

    for para in paragraphs:
        if len(current) + len(para) < CHUNK_SIZE:
            current += para + "\n"
        else:
            chunks.append(current)
            current = para + "\n"

    if current.strip():
        chunks.append(current)

    return chunks


def extract_chunk(chunk: str):
    prompt = f"""
Extract interview question-answer pairs from the text snippet below.

CRITICAL INSTRUCTIONS:
- Return ONLY JSON.
- Escape all double quotes inside strings properly using standard JSON rules.
- Do NOT include markdown code blocks.

Return Format:
{{
    "questions": [
        {{ "question": "Question text here", "answer": "Answer text here" }}
    ]
}}

Article Text:
{chunk}
"""
    system_prompt = "You are a Senior Technical Interviewer extracting question-answer pairs into clean JSON."
    return generate_llm_json(prompt, system_prompt)


def deduplicate_questions(questions):
    seen = set()
    final = []

    for q in questions:
        question = q.get("question", "").strip()
        answer = q.get("answer", "").strip()

        if not question:
            continue

        key = question.lower()

        if key in seen:
            continue

        seen.add(key)

        final.append({
            "question": question,
            "answer": answer
        })

    return final


def extract_interview_questions(source: dict):
    url = source["url"]
    print(f"\nScraping : {url}")

    response = requests.get(
        url,
        headers=HEADERS,
        timeout=30
    )
    response.raise_for_status()

    article = trafilatura.extract(
        response.text,
        include_comments=False,
        include_tables=False,
        include_images=False,
        include_links=False
    )

    if not article:
        raise Exception("Trafilatura extraction failed.")

    chunks = split_text(article)
    print(f"Chunks created: {len(chunks)}")

    def process_chunk(index, chunk):
        print(f"Processing Chunk {index + 1}/{len(chunks)}")
        try:
            result = extract_chunk(chunk)
            return result.get("questions", [])
        except Exception as exc:
            print(f"Chunk {index + 1} extraction failed:", exc)
            return []

    # Keep concurrency bounded to avoid overwhelming the LLM provider.
    with ThreadPoolExecutor(max_workers=max(1, min(3, len(chunks)))) as executor:
        chunk_results = list(executor.map(
            lambda pair: process_chunk(*pair), enumerate(chunks)
        ))
    questions = [question for batch in chunk_results for question in batch]

    questions = deduplicate_questions(questions)
    print(f"Total Questions extracted: {len(questions)}")

    return {
        "technology": source["title"],
        "source": url,
        "questions": questions
    }


def extract_from_sources(sources):
    combined = {
        "technology": "",
        "source": "multiple",
        "questions": []
    }
    seen = set()

    # Tavily returns up to one preferred result for each query. Try all of
    # those links and keep distinct questions; a single blocked page should not
    # discard usable questions extracted from another source.
    for source in sources[:3]:
        try:
            result = extract_interview_questions(source)
            questions = result.get("questions") or []
            count = len(questions)

            print(f"{source['url']} -> {count} questions")
            if not combined["technology"]:
                combined["technology"] = result.get("technology") or source.get("title", "")
            for question in questions:
                key = (question.get("question") or "").strip().casefold()
                if not key or key in seen:
                    continue
                seen.add(key)
                combined["questions"].append({
                    **question,
                    "source_url": source.get("url"),
                    "source_title": source.get("title"),
                })

        except Exception as e:
            print("Source failed :", source["url"])
            print(e)
            continue

    print(f"Website source total: {len(combined['questions'])} unique questions")
    return combined
