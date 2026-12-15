# backend/routes/questions.py
import logging
import traceback
import json
from typing import Optional

from fastapi import APIRouter, Header, HTTPException, Query
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, Field

from config import supabase
from services.knowledge_builder.practice_skill import (
    get_cached_practice_skill,
    practice_skill,
    practice_skill_events,
)
from services.knowledge_builder.knowledge_graph_cache import get_or_create_knowledge_graph
from services.resume_section_questions import (
    get_or_generate_section_questions,
    get_smart_categories,
    is_skills_heading,
)
from services.auth import AuthenticationError, get_authenticated_user_id

logger = logging.getLogger(__name__)

router = APIRouter(
    prefix="/practice",
    tags=["Practice"]
)


class ResumeSectionRequest(BaseModel):
    user_id: str
    section_name: str = Field(min_length=1, max_length=120)
    question_count: int = Field(default=20, ge=15, le=20)
    regenerate: bool = Field(default=False)


class SkillProgressUpdate(BaseModel):
    visited_question_ids: list[str] = Field(default_factory=list, max_length=1000)
    last_question_id: Optional[str] = Field(default=None, max_length=64)
    last_index: int = Field(default=0, ge=0, le=1000)
    total_questions: int = Field(default=0, ge=0, le=1000)


def authenticated_skill_progress_user(authorization: str | None) -> str:
    try:
        return get_authenticated_user_id(authorization)
    except AuthenticationError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc


@router.get("/progress")
def get_skill_progress(
    skills: list[str] = Query(default=[]),
    authorization: str | None = Header(default=None),
):
    user_id = authenticated_skill_progress_user(authorization)
    skill_keys = list(dict.fromkeys(skill.strip().lower() for skill in skills if skill.strip()))
    if not skill_keys:
        return {"progress": {}}
    try:
        response = (
            supabase.table("user_skill_progress")
            .select("skill_key, visited_question_ids, last_question_id, last_index, total_questions")
            .eq("user_id", user_id)
            .in_("skill_key", skill_keys)
            .execute()
        )
        return {"progress": {row["skill_key"]: row for row in (response.data or [])}}
    except Exception as exc:
        logger.exception("Could not load skill progress")
        raise HTTPException(status_code=500, detail="Could not load practice progress") from exc


@router.put("/progress/{skill:path}")
def save_skill_progress(
    skill: str,
    payload: SkillProgressUpdate,
    authorization: str | None = Header(default=None),
):
    user_id = authenticated_skill_progress_user(authorization)
    skill_key = skill.strip().lower()
    if not skill_key or len(skill_key) > 120:
        raise HTTPException(status_code=400, detail="A valid skill name is required")
    progress = {
        "user_id": user_id,
        "skill_key": skill_key,
        "visited_question_ids": list(dict.fromkeys(payload.visited_question_ids)),
        "last_question_id": payload.last_question_id,
        "last_index": payload.last_index,
        "total_questions": payload.total_questions,
    }
    try:
        response = supabase.table("user_skill_progress").upsert(
            progress, on_conflict="user_id,skill_key"
        ).execute()
        return {"success": True, "progress": (response.data or [progress])[0]}
    except Exception as exc:
        logger.exception("Could not save skill progress for %s", skill_key)
        raise HTTPException(status_code=500, detail="Could not save practice progress") from exc


@router.get("/categories/{user_id}")
async def get_categories_endpoint(user_id: str):
    """Returns smart, clean resume categories for interview practice.

    Excludes non-interview sections (Summary, Objective, Contact Info, etc.)
    and consolidates technical skills into a single category.
    """
    try:
        result = (
            supabase.table("resume_data")
            .select("parsed_json")
            .eq("user_id", user_id)
            .limit(1)
            .execute()
        )

        # Use a list query here instead of maybe_single(): the practice landing
        # page needs an ordinary empty result when a user has not uploaded a
        # resume yet, and some PostgREST client versions return no response
        # object for an empty maybe_single() result.
        rows = getattr(result, "data", None) or []
        if not rows:
            return {
                "success": True,
                "user_id": user_id,
                "categories": [],
            }

        parsed_json = (rows[0] or {}).get("parsed_json") or {}
        categories = get_smart_categories(parsed_json)

        return {
            "success": True,
            "user_id": user_id,
            "categories": categories
        }
    except HTTPException:
        raise
    except Exception as exc:
        logger.exception("Failed to retrieve smart categories")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to load resume categories: {str(exc)}"
        )


@router.get("/knowledge-graph/{skill}")
async def get_knowledge_graph(skill: str):
    """Retrieves a cached graph or creates and stores it without making questions."""
    skill_key = skill.strip().lower()

    try:
        return {
            "skill_name": skill_key,
            "knowledge_graph": get_or_create_knowledge_graph(skill_key),
        }
    except Exception as exc:
        logger.exception("Knowledge graph retrieval or generation failed")
        raise HTTPException(
            status_code=500,
            detail=f"Failed to build knowledge graph for '{skill_key}': {exc}"
        )


@router.post("/section")
def practice_resume_section(payload: ResumeSectionRequest):
    """Generates or retrieves 15-20 grounded + generalized interview questions

    for any resume section (Experience, Projects, Education, etc.).
    """
    if is_skills_heading(payload.section_name):
        raise HTTPException(
            status_code=400,
            detail="Use the dedicated skills practice pipeline at /practice/skills for skills."
        )

    try:
        bank = get_or_generate_section_questions(
            user_id=payload.user_id,
            section_name=payload.section_name,
            question_count=payload.question_count,
            regenerate=payload.regenerate
        )
        return bank
    except ValueError as val_err:
        logger.warning(f"Validation error in section practice: {val_err}")
        raise HTTPException(status_code=400, detail=str(val_err))
    except Exception as exc:
        logger.exception("Resume section question generation failed")
        raise HTTPException(
            status_code=500,
            detail=f"Question generation failed: {exc}"
        )


@router.get("/section/{user_id}/{section_name:path}")
def practice_resume_section_get(
    user_id: str,
    section_name: str,
    regenerate: bool = Query(default=False)
):
    """GET route counterpart for fetching or regenerating questions for a resume section."""
    if is_skills_heading(section_name):
        raise HTTPException(
            status_code=400,
            detail="Use the dedicated skills practice pipeline at /practice/skills for skills."
        )

    try:
        bank = get_or_generate_section_questions(
            user_id=user_id,
            section_name=section_name,
            question_count=20,
            regenerate=regenerate
        )
        return bank
    except ValueError as val_err:
        raise HTTPException(status_code=400, detail=str(val_err))
    except Exception as exc:
        logger.exception("Resume section question generation failed")
        raise HTTPException(status_code=500, detail=f"Question generation failed: {exc}")


@router.get("/status/{skill:path}")
def practice_status(skill: str):
    """Check the question cache before the practice page starts generation."""
    try:
        cached = get_cached_practice_skill(skill)
        return cached or {"cached": False}
    except Exception as exc:
        logger.warning("Practice cache status lookup failed: %s", exc)
        return {"cached": False}


@router.get("/generate/{skill:path}")
def practice_generate_stream(skill: str):
    """Stream real LangGraph task progress while creating a question bank."""
    def events():
        for event in practice_skill_events(skill):
            yield f"data: {json.dumps(event)}\n\n"

    return StreamingResponse(
        events(),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )


@router.get("/{skill:path}")
def practice(skill: str):
    """Generates or loads practice questions for a specific technical skill."""
    try:
        return practice_skill(skill)
    except Exception as e:
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=str(e))
