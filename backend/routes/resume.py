import os
import tempfile

from fastapi import APIRouter, HTTPException

from config import supabase
from services.resume_parser import extract_resume_text


router = APIRouter()


# @router.post("/parse-resume/{user_id}")
# def parse_resume(user_id: str):

#     try:

#         file_path = f"{user_id}/resume.pdf"

#         # Download latest resume
#         response = (
#             supabase.storage
#             .from_("resumes")
#             .download(file_path)
#         )

#         if not response:
#             raise HTTPException(
#                 status_code=404,
#                 detail="Resume not found"
#             )

#         # Save temporarily
#         with tempfile.NamedTemporaryFile(
#             delete=False,
#             suffix=".pdf"
#         ) as temp_file:

#             temp_file.write(response)
#             temp_pdf_path = temp_file.name

#         # Extract text
#         resume_text = extract_resume_text(
#             temp_pdf_path
#         )

#         # Cleanup temp file
#         os.remove(temp_pdf_path)

#         # Store parsed data
#         supabase.table("resume_data").upsert({
#             "user_id": user_id,
#             "resume_text": resume_text,
#             "parsed_json": {}
#         }).execute()

#         # Mark as parsed
#         supabase.table(
#             "resume_metadata"
#         ).update({
#             "parsed": True
#         }).eq(
#             "user_id",
#             user_id
#         ).execute()

#         return {
#             "success": True,
#             "characters": len(resume_text)
#         }

#     except Exception as e:

#         raise HTTPException(
#             status_code=500,
#             detail=str(e)
#         )