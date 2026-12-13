import os
from fastapi import APIRouter, UploadFile, File, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from groq import Groq
import edge_tts
from dotenv import load_dotenv
from langsmith import traceable
from services.observability import langsmith_trace

load_dotenv()
router = APIRouter(prefix="/speech", tags=["speech"])

# Initialize Groq client
client = Groq(api_key=os.getenv("GROQ_API_KEY"))


@traceable(name="Groq speech transcription", run_type="llm")
def transcribe_with_groq(filename, contents):
    return client.audio.transcriptions.create(
        file=(filename, contents),
        model="whisper-large-v3",
        response_format="json",
    )

class TTSPayload(BaseModel):
    text: str
    voice: str = "en-US-ChristopherNeural"

@router.post("/transcribe")
async def transcribe_audio(file: UploadFile = File(...)):
    try:
        contents = await file.read()
        filename = file.filename or "recording.webm"
        
        # Pass file bytes directly to Groq Whisper API
        with langsmith_trace("speech_transcription", tags=["speech", "transcription"]):
            transcription = transcribe_with_groq(filename, contents)
        
        text = transcription.text.strip()
        return {
            "text": text,
            "transcript": text
        }
    except Exception as e:
        print(f"Transcription error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.get("/tts")
async def text_to_speech(
    text: str = Query(..., description="Text to synthesize to speech"),
    voice: str = Query("en-US-ChristopherNeural", description="Neural voice name")
):
    try:
        if not text.strip():
            raise HTTPException(status_code=400, detail="Text cannot be empty")
        
        communicate = edge_tts.Communicate(text=text, voice=voice)
        
        async def audio_generator():
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    yield chunk["data"]
        
        return StreamingResponse(
            audio_generator(),
            media_type="audio/mpeg",
            headers={
                "Cache-Control": "no-cache",
                "Content-Disposition": "inline; filename=speech.mp3"
            }
        )
    except Exception as e:
        print(f"TTS error: {e}")
        raise HTTPException(status_code=500, detail=str(e))

@router.post("/tts")
async def text_to_speech_post(payload: TTSPayload):
    try:
        if not payload.text.strip():
            raise HTTPException(status_code=400, detail="Text cannot be empty")
        
        communicate = edge_tts.Communicate(text=payload.text, voice=payload.voice)
        
        async def audio_generator():
            async for chunk in communicate.stream():
                if chunk["type"] == "audio":
                    yield chunk["data"]
        
        return StreamingResponse(
            audio_generator(),
            media_type="audio/mpeg",
            headers={
                "Cache-Control": "no-cache",
                "Content-Disposition": "inline; filename=speech.mp3"
            }
        )
    except Exception as e:
        print(f"TTS POST error: {e}")
        raise HTTPException(status_code=500, detail=str(e))
