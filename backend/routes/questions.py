# backend/routes/questions.py

from typing import Optional
from pydantic import BaseModel, Field
from fastapi import APIRouter, HTTPException

from config import supabase
from services.question_generator import generate_questions_from_resume


router = APIRouter(
    prefix="/questions",
    tags=["questions"],
)


def validate_user_id(user_id: str):
    if not user_id or user_id == "undefined" or user_id == "null":
        raise HTTPException(
            status_code=400,
            detail="Valid user_id is required",
        )


class GenerateRequest(BaseModel):
    user_id: str


class UpdateRequest(BaseModel):
    reviewed: Optional[bool] = None
    confidence: Optional[int] = Field(
        default=None,
        ge=1,
        le=5,
    )


@router.post("/generate")
def generate_questions(payload: GenerateRequest):

    user_id = payload.user_id
    validate_user_id(user_id)

    # Read parsed resume JSON
    result = (
        supabase
        .table("resume_data")
        .select("parsed_json")
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    resume_data = result.data[0] if result.data else None

    if not resume_data:
        raise HTTPException(
            status_code=404,
            detail="Upload and parse your resume before generating questions.",
        )

    parsed_json = resume_data.get("parsed_json")

    if not parsed_json:
        raise HTTPException(
            status_code=400,
            detail="Resume must be parsed first",
        )

    try:
        questions = generate_questions_from_resume(parsed_json)

    except Exception as e:
        raise HTTPException(
            status_code=500,
            detail=str(e),
        )

    if not questions:
        raise HTTPException(
            status_code=500,
            detail="No questions generated",
        )

    rows = []

    for q in questions:

        if not q.get("question"):
            continue

        if not q.get("answer"):
            continue

        rows.append({
            "user_id": user_id,
            "category": q.get("category", "General"),
            "question_text": q["question"].strip(),
            "answer_text": q["answer"].strip(),
            "difficulty": q.get(
                "difficulty",
                "Medium"
            ),
            "source_tag": q.get("source"),
        })

    if not rows:
        raise HTTPException(
            status_code=500,
            detail="Generated questions were empty",
        )

    # Regenerate = wipe old questions
    supabase.table(
        "resume_questions"
    ).delete().eq(
        "user_id",
        user_id
    ).execute()

    inserted = (
        supabase
        .table("resume_questions")
        .insert(rows)
        .execute()
    )

    return {
        "count": len(inserted.data),
    }


@router.get("/{user_id}")
def get_questions(user_id: str):
    validate_user_id(user_id)

    result = (
        supabase
        .table("resume_questions")
        .select("*")
        .eq("user_id", user_id)
        .order("category")
        .order("created_at")
        .execute()
    )

    grouped = {}

    for row in result.data:

        category = row["category"]

        if category not in grouped:
            grouped[category] = []

        grouped[category].append(row)

    categories = []

    for category, questions in grouped.items():

        reviewed_count = sum(
            1 for q in questions
            if q["reviewed"]
        )

        ratings = [
            q["confidence"]
            for q in questions
            if q["confidence"]
        ]

        avg_confidence = None

        if ratings:
            avg_confidence = round(
                sum(ratings) / len(ratings),
                1
            )

        categories.append({
            "category": category,
            "total": len(questions),
            "reviewed": reviewed_count,
            "avg_confidence": avg_confidence,
            "questions": questions,
        })

    return {
        "total": len(result.data),

        "reviewed_total": sum(
            1
            for q in result.data
            if q["reviewed"]
        ),

        "categories": categories,
    }


@router.patch("/{question_id}")
def update_question(
    question_id: str,
    payload: UpdateRequest,
):

    update_data = {
        k: v
        for k, v in payload.dict().items()
        if v is not None
    }

    if not update_data:
        raise HTTPException(
            status_code=400,
            detail="Nothing to update",
        )

    result = (
        supabase
        .table("resume_questions")
        .update(update_data)
        .eq("id", question_id)
        .execute()
    )

    if not result.data:
        raise HTTPException(
            status_code=404,
            detail="Question not found",
        )

    return {
        "updated": result.data[0]
    }
