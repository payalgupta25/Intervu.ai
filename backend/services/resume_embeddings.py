from sentence_transformers import SentenceTransformer


# Load once when server starts
model = SentenceTransformer(
    "all-MiniLM-L6-v2"
)


def chunk_resume(text: str):

    paragraphs = [
        p.strip()
        for p in text.split("\n\n")
        if p.strip()
    ]

    chunks = []

    current_chunk = ""

    for paragraph in paragraphs:

        # First paragraph case
        if not current_chunk:

            current_chunk = paragraph
            continue

        # Add if still under limit
        if len(current_chunk) + len(paragraph) < 500:

            current_chunk += "\n\n" + paragraph

        else:

            chunks.append(
                current_chunk
            )

            current_chunk = paragraph


    if current_chunk:

        chunks.append(
            current_chunk
        )

    return chunks

def generate_embeddings(text: str):

    chunks = chunk_resume(text)

    embeddings = model.encode(
        chunks
    )

    result = []

    for index, (chunk, embedding) in enumerate(
        zip(chunks, embeddings)
    ):

        result.append({

            "chunk_index": index,

            "chunk_text": chunk,

            "embedding": embedding.tolist()

        })

    return result