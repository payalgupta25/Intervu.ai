import fitz


def extract_resume_text(
    pdf_path: str
) -> str:

    doc = fitz.open(pdf_path)

    pages = []

    for page in doc:
        pages.append(
            page.get_text("text")
        )

    doc.close()

    return "\n".join(pages).strip()