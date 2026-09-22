# backend/routes/questions.py
import logging
import traceback
from typing import Optional

from fastapi import APIRouter, HTTPException
from pydantic import BaseModel, Field

from config import supabase
from services.knowledge_builder.practice_skill import practice_skill
from services.resume_section_questions import generate_section_questions

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/practice",
    tags=["Practice"]
)


class ResumeSectionRequest(BaseModel):
    user_id: str
    section_name: str = Field(min_length=1, max_length=120)
    question_count: int = Field(default=20, ge=10, le=50)



@router.get("/knowledge-graph/{skill}")
async def get_knowledge_graph(skill: str):

    skill_key = skill.strip().lower()

    try:
        result = (
            supabase
            .table("skill_knowledge")
            .select("skill_name, knowledge_graph")
            .eq("skill_name", skill_key)
            .limit(1)
            .execute()
        )

        if not result.data:
            raise HTTPException(
                status_code=404,
                detail=f"No knowledge graph found for '{skill_key}'"
            )

        row = result.data[0]

        return {
            "skill_name": row["skill_name"],
            "knowledge_graph": row["knowledge_graph"]
        }

    except HTTPException:
        raise

    except Exception as e:
        print("Knowledge graph retrieval failed:", e)

        raise HTTPException(
            status_code=500,
            detail="Failed to retrieve knowledge graph"
        )



def _find_section(parsed_resume: dict, section_name: str):
    """Case-insensitive lookup preserves arbitrary original section headings."""
    sections = parsed_resume.get("sections") or {}
    wanted = section_name.strip().casefold()
    for name, value in sections.items():
        if str(name).strip().casefold() == wanted:
            return name, value
    return None, None


@router.post("/section")
def practice_resume_section(payload: ResumeSectionRequest):
    """Generate questions for any parsed section except the dedicated Skills flow."""
    if "skill" in payload.section_name.casefold():
        raise HTTPException(status_code=400, detail="Use the dedicated skills practice pipeline for skills.")
    try:
        result = (
            supabase.table("resume_data")
            .select("parsed_json")
            .eq("user_id", payload.user_id)
            .maybe_single()
            .execute()
        )
        parsed_resume = (result.data or {}).get("parsed_json") or {}
        actual_name, section_value = _find_section(parsed_resume, payload.section_name)
        if actual_name is None:
            raise HTTPException(status_code=404, detail="That resume section was not found.")
        return generate_section_questions(actual_name, section_value, payload.question_count)
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Resume section question generation failed")
        raise HTTPException(status_code=500, detail=f"Question generation failed: {exc}")


@router.get("/{skill:path}")
def practice(skill: str):
    
    try:
        return practice_skill(skill)
    except Exception as e:
        traceback.print_exc()   # terminal me poora traceback print karega
        raise HTTPException(status_code=500, detail=str(e))