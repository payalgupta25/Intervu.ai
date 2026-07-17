# from fastapi import APIRouter, UploadFile, File
# from faster_whisper import WhisperModel

# router = APIRouter(
#     prefix="/speech",
#     tags=["Speech"]
# )

# # Load the model ONCE when this file is imported
# model = WhisperModel(
#     "small",
#     device="cpu",
#     compute_type="int8"
# )


# @router.post("/transcribe")
# async def transcribe_audio(file: UploadFile = File(...)):
#     return {
#         "message": "Endpoint working!"
#     }

from fastapi import APIRouter, UploadFile, File
from faster_whisper import WhisperModel
import tempfile
import os

router = APIRouter(
    prefix="/speech",
    tags=["Speech"]
)

# Load model once
model = WhisperModel(
    "small",
    device="cpu",
    compute_type="int8"
)


@router.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):

    # Create a temporary file with the same extension
    suffix = os.path.splitext(file.filename)[1]

    with tempfile.NamedTemporaryFile(delete=False, suffix=suffix) as temp:

        temp.write(await file.read())

        temp_path = temp.name

    try:

        segments, info = model.transcribe(
            temp_path,
            beam_size=5,
            language="en"
        )

        transcript = ""

        for segment in segments:
            transcript += segment.text + " "

        return {
            "success": True,
            "language": info.language,
            "transcript": transcript.strip()
        }

    finally:

        os.remove(temp_path)