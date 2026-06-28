# from fastapi import FastAPI
# from routes.resume import router as resume_router


# app = FastAPI()


# app.include_router(
#     resume_router
# )


# @app.get("/")
# def home():

#     return {
#         "message": "Intervu Backend Running 🚀"
#     }


from services.resume_parser import extract_resume_text
from services.resume_llm import generate_resume_json

from supabase import create_client
from dotenv import load_dotenv

import tempfile
import os
import json

from fastapi import FastAPI

load_dotenv()

supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_SERVICE_ROLE_KEY")
)

from services.resume_parser import (
    extract_resume_text
)

from services.resume_llm import (
    generate_resume_json
)


app = FastAPI()


@app.get("/")
def home():

    text = extract_resume_text(
        "resume.pdf"
    )

    parsed_json = generate_resume_json(
        text
    )

    return parsed_json


@app.post("/parse-resume/{user_id}")
def parse_resume(user_id: str):

    try:

        # Fetch metadata
        response = (
            supabase
            .table("resume_metadata")
            .select("*")
            .eq("user_id", user_id)
            .single()
            .execute()
        )

        resume = response.data

        if not resume:
            return {
                "error": "Resume not found"
            }

        storage_path = resume["storage_path"]

        # Download PDF bytes
        pdf_bytes = (
            supabase
            .storage
            .from_("resumes")
            .download(storage_path)
        )

        # Temporary file
        with tempfile.NamedTemporaryFile(
            delete=False,
            suffix=".pdf"
        ) as temp:

            temp.write(pdf_bytes)
            temp_path = temp.name

        # Extract text
        resume_text = extract_resume_text(
            temp_path
        )

        os.remove(temp_path)

        # Generate JSON
        parsed_json = generate_resume_json(
            resume_text
        )

        # Save everything
        supabase.table(
            "resume_metadata"
        ).update({

            "resume_text": resume_text,
            "parsed_json": parsed_json,
            "parsed": True

        }).eq(
            "user_id",
            user_id
        ).execute()

        return {
            "success": True,
            "parsed_json": parsed_json
        }

    except Exception as e:

        return {
            "error": str(e)
        }