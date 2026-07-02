from fastapi import FastAPI
from supabase import create_client
from dotenv import load_dotenv

from services.resume_embeddings import generate_embeddings
from fastapi.middleware.cors import CORSMiddleware
from services.resume_parser import extract_resume_text
from services.resume_llm import generate_resume_json

from routes.repo import router as github_router
from services.github_service import clone_repo

import tempfile
import os


load_dotenv()

supabase = create_client(
    os.getenv("SUPABASE_URL"),
    os.getenv("SUPABASE_SERVICE_ROLE_KEY")
)




app = FastAPI()
app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        "http://localhost:5173"
    ],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],
)

app.include_router(
    github_router,
    prefix="/github",
    tags=["github"]
)


@app.get("/")
def home():

    return {
        "message": "Intervu Backend Running 🚀"
    }




@app.post("/parse-resume/{user_id}")
def parse_resume(user_id: str):

    try:

        # Fetch resume metadata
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
                "success": False,
                "error": "Resume not found"
            }

        storage_path = resume["storage_path"]

        # Download PDF from Supabase Storage
        pdf_bytes = (
            supabase
            .storage
            .from_("resumes")
            .download(storage_path)
        )

        # Create temporary file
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

        # Delete temporary file
        os.remove(temp_path)

        # Generate structured JSON
        parsed_json = generate_resume_json(
            resume_text
        )

        # Delete old embeddings
        supabase.table(
            "resume_embeddings"
        ).delete().eq(
            "user_id",
            user_id
        ).execute()


        # Generate new embeddings
        embeddings = generate_embeddings(
            resume_text
        )


        # Prepare rows for DB
        embedding_rows = []

        for item in embeddings:
        
            embedding_rows.append({
            
                "user_id": user_id,

                "chunk_index": item["chunk_index"],

                "chunk_text": item["chunk_text"],

                "embedding": item["embedding"]

            })


        # Insert into pgvector table
        supabase.table(
            "resume_embeddings"
        ).insert(
            embedding_rows
        ).execute()

        # Update database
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

            "message": "Resume parsed successfully",

            "parsed_json": parsed_json

        }

    except Exception as e:

        print(e)

        return {

            "success": False,

            "error": str(e)

        }