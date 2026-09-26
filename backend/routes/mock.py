# backend/routes/mock.py
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from services.interview.graph import build_interview_graph
from db.interview_sessions import get_interview_domain


router = APIRouter(
    prefix="/interview",
    tags=["Interview"]
)


class StartInterviewRequest(BaseModel):
    user_id: str


@router.post("/start")
async def start_interview(
    request: StartInterviewRequest
):
    try:
        domain = get_interview_domain(request.user_id)

        graph = build_interview_graph()

        initial_state = {
            "user_id": request.user_id,
            "domain": domain,
            "question_number": 0,
            "conversation_history": [],
            "status": "starting",
        }

        result = graph.invoke(initial_state)

        return {
            "success": True,
            "session_id": result.get("session_id"),
            "domain": domain,
            "status": result.get("status"),
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )

    except Exception as exc:
        print(f"Interview start error: {exc}")

        raise HTTPException(
            status_code=500,
            detail="Failed to start interview"
        )