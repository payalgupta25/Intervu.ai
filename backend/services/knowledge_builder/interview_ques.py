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


import json
import os
import requests
import trafilatura

from groq import Groq
from dotenv import load_dotenv

load_dotenv()

client = Groq(
    api_key=os.getenv("GROQ_API_KEY")
)

HEADERS = {
    "User-Agent": "IntervuBot/1.0"
}

CHUNK_SIZE = 4500


# --------------------------------------------------------
# Better chunking
# --------------------------------------------------------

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


# --------------------------------------------------------
# LLM extraction
# --------------------------------------------------------

def extract_chunk(chunk: str):

    prompt = f"""
You are a Senior Technical Interviewer.

Extract EVERY interview question present in the article.

Rules:

- Return ONLY JSON.
- Do NOT summarize.
- Do NOT invent questions.
- Ignore:
    - advertisements
    - navigation
    - interview experiences
    - comments
    - author notes
    - unrelated examples
- Merge answers spread across multiple paragraphs.
- Preserve technical details.
- Ignore duplicate questions.

If no interview questions exist:

{{
    "questions":[]
}}

Return:

{{
    "questions":[
        {{
            "question":"",
            "answer":""
        }}
    ]
}}

Article:

{chunk}
"""

    response = client.chat.completions.create(

        model="llama-3.1-8b-instant",

        temperature=0,

        response_format={
            "type": "json_object"
        },

        messages=[
            {
                "role": "user",
                "content": prompt
            }
        ]
    )

    return json.loads(
        response.choices[0].message.content
    )


# --------------------------------------------------------
# Remove duplicates
# --------------------------------------------------------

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


# --------------------------------------------------------
# Extract from ONE URL
# --------------------------------------------------------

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

    print(f"Chunks : {len(chunks)}")

    questions = []

    for i, chunk in enumerate(chunks):

        print(f"Chunk {i+1}/{len(chunks)}")

        try:

            result = extract_chunk(chunk)

            questions.extend(

                result.get("questions", [])

            )

        except Exception as e:

            print("Chunk failed :", e)

            continue

    questions = deduplicate_questions(questions)

    print(f"Questions extracted : {len(questions)}")

    return {

        "technology": source["title"],

        "source": url,

        "questions": questions

    }


# --------------------------------------------------------
# Try MULTIPLE URLs
# --------------------------------------------------------

def extract_from_sources(sources):

    best = {

        "technology": "",

        "source": "",

        "questions": []

    }

    for source in sources:

        try:

            result = extract_interview_questions(source)

            count = len(result["questions"])

            print(f"{source['url']} -> {count} questions")

            if count > len(best["questions"]):

                best = result

            # good enough
            if count >= 40:

                return result

        except Exception as e:

            print("Source failed :", source["url"])

            print(e)

            continue

    return best