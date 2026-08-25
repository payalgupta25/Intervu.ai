# from sentence_transformers import SentenceTransformer


# # Load once when server starts
# model = SentenceTransformer(
#     "all-MiniLM-L6-v2"
# )


# def chunk_resume(text: str):

#     paragraphs = [
#         p.strip()
#         for p in text.split("\n\n")
#         if p.strip()
#     ]

#     chunks = []

#     current_chunk = ""

#     for paragraph in paragraphs:

#         # First paragraph case
#         if not current_chunk:

#             current_chunk = paragraph
#             continue

#         # Add if still under limit
#         if len(current_chunk) + len(paragraph) < 500:

#             current_chunk += "\n\n" + paragraph

#         else:

#             chunks.append(
#                 current_chunk
#             )

#             current_chunk = paragraph


#     if current_chunk:

#         chunks.append(
#             current_chunk
#         )

#     return chunks

# def generate_embeddings(text: str):

#     chunks = chunk_resume(text)

#     embeddings = model.encode(
#         chunks
#     )

#     result = []

#     for index, (chunk, embedding) in enumerate(
#         zip(chunks, embeddings)
#     ):

#         result.append({

#             "chunk_index": index,

#             "chunk_text": chunk,

#             "embedding": embedding.tolist()

#         })

#     return result


import os
from google import genai

# Initialize Gemini Client (uses GEMINI_API_KEY from environment)
client = genai.Client(api_key=os.getenv("GEMINI_API_KEY"))

def chunk_resume(text: str):
    paragraphs = [
        p.strip()
        for p in text.split("\n\n")
        if p.strip()
    ]

    chunks = []
    current_chunk = ""

    for paragraph in paragraphs:
        if not current_chunk:
            current_chunk = paragraph
            continue

        if len(current_chunk) + len(paragraph) < 500:
            current_chunk += "\n\n" + paragraph
        else:
            chunks.append(current_chunk)
            current_chunk = paragraph

    if current_chunk:
        chunks.append(current_chunk)

    return chunks

def generate_embeddings(text: str):
    chunks = chunk_resume(text)

    if not chunks:
        return []

    # Request embeddings directly via Gemini Cloud API
    response = client.models.embed_content(
        model="text-embedding-004",
        contents=chunks,
    )

    result = []
    for index, (chunk, embedding_obj) in enumerate(zip(chunks, response.embeddings)):
        result.append({
            "chunk_index": index,
            "chunk_text": chunk,
            "embedding": embedding_obj.values
        })

    return result