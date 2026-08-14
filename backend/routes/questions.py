# backend/routes/questions.py
import logging
import traceback

from fastapi import APIRouter, HTTPException

from services.knowledge_builder.practice_skill import practice_skill

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/practice",
    tags=["Practice"]
)


@router.get("/{skill:path}")
def practice(skill: str):
    
    try:
        return practice_skill(skill)
    except Exception as e:
        traceback.print_exc()   # terminal me poora traceback print karega
        raise HTTPException(status_code=500, detail=str(e))