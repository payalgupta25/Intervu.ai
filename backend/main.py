from fastapi import FastAPI
from services.resume_parser import extract_resume_text

app = FastAPI()


@app.get("/")
def home():

    text = extract_resume_text(
        "resume.pdf"
    )

    return {
        "total_words": len(text.split()),
        "preview": text
    }