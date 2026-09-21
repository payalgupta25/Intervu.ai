import os
from fastapi import APIRouter, UploadFile, File, HTTPException
from groq import Groq
from dotenv import load_dotenv

load_dotenv()
router = APIRouter(prefix="/speech", tags=["speech"])

# Initialize Groq client
client = Groq(api_key=os.getenv("GROQ_API_KEY"))

@router.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        
        # Pass file bytes directly to Groq Whisper API
        transcription = client.audio.transcriptions.create(
            file=(file.filename, contents),
            model="whisper-large-v3",
            response_format="json",
        )
        
        return {"text": transcription.text}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))