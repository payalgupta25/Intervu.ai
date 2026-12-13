# backend/main.py
from fastapi import FastAPI
from supabase import create_client, Client
from dotenv import load_dotenv
from fastapi.middleware.cors import CORSMiddleware
from fastapi import Request
from fastapi.responses import JSONResponse
import traceback
import logging
from contextlib import asynccontextmanager

from routes.speech import router as speech_router
from routes.questions import router as questions_router
from routes.repo import router as github_router
from routes.chat import router as chat_router
from routes.interview import router as interview_router
from routes.test import router as test_router
from routes.mock import router as mock_router
from services.chatbot.mcp_server import mcp, mcp_app

from services.resume_parser import extract_resume_text
from services.resume_llm import generate_resume_json
from services.github_service import clone_repo

import tempfile
import os

logger = logging.getLogger(__name__)


load_dotenv()

frontend_url = os.getenv("FRONTEND_URL", "http://localhost:5173")
SUPABASE_URL = os.getenv("SUPABASE_URL")
 
# Use the SERVICE_ROLE key on the backend (not the anon key) so we can
# read/write on behalf of users. Keep this out of the frontend entirely.
SUPABASE_KEY = os.getenv("SUPABASE_SERVICE_ROLE_KEY")


if not SUPABASE_URL or not SUPABASE_KEY:
    raise RuntimeError(
        "SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY missing from .env"
    )
 
supabase: Client = create_client(SUPABASE_URL, SUPABASE_KEY)

@asynccontextmanager
async def lifespan(app):
    async with mcp.session_manager.run():
        yield


app = FastAPI(lifespan=lifespan)
app.add_middleware(
    CORSMiddleware,

    allow_origins=[
        frontend_url,
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],

    allow_credentials=True,

    allow_methods=["*"],

    allow_headers=["*"],
)

@app.exception_handler(Exception)
async def global_exception_handler(request: Request, exc: Exception):
    print("\n" + "="*50)
    print(f"🔥 UNHANDLED ERROR AT {request.method} {request.url.path}")
    traceback.print_exc()
    print("="*50 + "\n")
    return JSONResponse(
        status_code=500,
        content={"success": False, "error": str(exc)}
    )


app.include_router(questions_router)

app.include_router(chat_router)

app.include_router(
    github_router,
    prefix="/github",
    tags=["github"]
)

app.include_router(speech_router)

app.include_router(mock_router)

app.include_router(interview_router)

app.include_router(test_router)

app.mount("/mcp", mcp_app)

@app.get("/")
def home():

    return {
        "message": "Intervu Backend Running 🚀"
    }




@app.post("/parse-resume/{user_id}")
def parse_resume(user_id: str):

    try:
        logger.info("Starting resume parse for user %s", user_id)

        # Fetch resume metadata
        response = (
            supabase
            .table("resume_metadata")
            .select("*")
            .eq("user_id", user_id)
            .order("uploaded_at", desc=True)
            .limit(1)
            .execute()
        )

        resume = response.data[0] if response.data else None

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
        logger.info("Downloaded resume PDF for user %s (%s bytes)", user_id, len(pdf_bytes))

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
        if not resume_text:
            raise ValueError("No readable text was found in this PDF. Try a text-based PDF rather than a scanned image.")
        logger.info("Extracted %s characters from resume for user %s", len(resume_text), user_id)

        # Generate structured JSON
        logger.info("Generating structured resume data for user %s", user_id)
        parsed_json = generate_resume_json(
            resume_text
        )
        logger.info("Finished structured resume parsing for user %s", user_id)

        # Section practice uses parsed resume data directly.
        supabase.table(
            "resume_data"
        ).upsert({
            "user_id": user_id,
            "resume_text": resume_text,
            "parsed_json": parsed_json
        }).execute()

        # Mark metadata as parsed
        supabase.table(
            "resume_metadata"
        ).update({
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
        logger.exception("Resume parsing failed for user %s", user_id)

        return {

            "success": False,

            "error": str(e)

        }
