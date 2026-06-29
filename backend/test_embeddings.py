from services.resume_embeddings import generate_embeddings


text = """
Education

MSIT
CGPA 9.1


Experience

Worked at Voxket.ai


Projects

Built Intervu.ai
"""


result = generate_embeddings(
    text
)

print(result[0].keys())

print(
    len(result[0]["embedding"])
)