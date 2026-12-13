# backend/routes/mock.py

import uuid
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from services.interview.graph import build_interview_graph
from db.interview_sessions import (
    get_interview_domain,
    get_session,
    update_session,
    get_latest_session,
    get_user_sessions,
)
from services.observability import langsmith_trace


router = APIRouter(
    prefix="/interview",
    tags=["Interview"]
)


class StartInterviewRequest(BaseModel):
    user_id: str

class InterviewAnswerRequest(BaseModel):
    session_id: str
    question_id: str
    answer: str
    thread_id: str

class EndInterviewRequest(BaseModel):
    session_id: str


@router.post("/start")
async def start_interview(
    request: StartInterviewRequest
):
    try:
        domain = get_interview_domain(request.user_id)

        graph = build_interview_graph()

        thread_id = str(uuid.uuid4())

        config = {
            "configurable": {
                "thread_id": thread_id
            }
        }

        initial_state = {
            "user_id": request.user_id,
            "domains": domain if isinstance(domain, list) else [domain],
            "question_number": 0,
            "conversation_history": [],
            "status": "starting",
            "thread_id": thread_id,
            "invocation_type": "start",
        }

        with langsmith_trace("interview_start", tags=["langgraph", "interview"]):
            result = graph.invoke(initial_state, config=config)

        question_plan = result.get("question_plan") or {}
        questions_list = question_plan.get("questions", [])

        return {
            "success": True,
            "session_id": result.get("session_id"),
            "domain": domain,
            "thread_id": thread_id,
            "current_question": result.get("current_question"),
            "question_id": result.get("question_id"),
            "question_type": result.get("current_question_type", "main"),
            "current_question_index": result.get("current_question_index", 1),
            "total_questions": len(questions_list),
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


@router.post("/answer")
async def submit_answer(
    request: InterviewAnswerRequest
):
    try:
        graph = build_interview_graph()

        config = {
            "configurable": {
                "thread_id": request.thread_id
            }
        }

        with langsmith_trace("interview_answer", tags=["langgraph", "interview"]):
            result = graph.invoke(
                {
                    "session_id": request.session_id,
                    "question_id": request.question_id,
                    "candidate_answer": request.answer,
                    "status": "answer_received",
                    "invocation_type": "answer",
                },
                config=config,
            )

        question_plan = result.get("question_plan") or {}
        questions_list = question_plan.get("questions", [])
        total_questions = len(questions_list) if questions_list else None

        is_follow_up = (
            result.get("current_question_type") == "follow_up"
            or "_f" in str(result.get("question_id", ""))
            or "_followup" in str(result.get("question_id", ""))
        )

        return {
            "success": True,
            "session_id": request.session_id,
            "thread_id": request.thread_id,
            "question_id": result.get("question_id"),
            "current_question": result.get("current_question"),
            "follow_up_question": result.get("follow_up_question"),
            "should_follow_up": result.get("should_follow_up"),
            "is_follow_up": is_follow_up,
            "question_type": result.get("current_question_type", "main"),
            "parent_question_id": result.get("parent_question_id"),
            "technical_accuracy": result.get("technical_accuracy"),
            "clarity_score": result.get("clarity_score"),
            "feedback": result.get("feedback"),
            "current_question_index": result.get("current_question_index"),
            "total_questions": total_questions,
            "status": result.get("status"),
        }

    except ValueError as exc:
        raise HTTPException(
            status_code=400,
            detail=str(exc)
        )

    except Exception as exc:
        print(f"Interview answer error: {exc}")

        raise HTTPException(
            status_code=500,
            detail="Failed to process interview answer"
        )


@router.get("/session/{session_id}")
async def get_interview_session(session_id: str):
    try:
        session = get_session(session_id)
        return {
            "success": True,
            "session": session
        }
    except Exception as exc:
        raise HTTPException(
            status_code=404,
            detail=f"Interview session not found: {exc}"
        )


@router.get("/user/{user_id}/latest")
async def get_latest_session_route(user_id: str):
    try:
        session = get_latest_session(user_id)
        return {
            "success": True,
            "session": session
        }
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc)
        )


@router.get("/user/{user_id}/all")
async def get_user_sessions_route(user_id: str):
    try:
        sessions = get_user_sessions(user_id)
        return {
            "success": True,
            "sessions": sessions
        }
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=str(exc)
        )


@router.post("/end")
async def end_interview(request: EndInterviewRequest):
    try:
        updated = update_session(request.session_id, {"status": "completed"})
        return {
            "success": True,
            "session": updated
        }
    except Exception as exc:
        raise HTTPException(
            status_code=500,
            detail=f"Failed to end interview: {exc}"
        )
