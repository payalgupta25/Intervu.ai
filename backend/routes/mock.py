# backend/routes/mock.py

import uuid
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

class InterviewAnswerRequest(BaseModel):
    session_id: str
    question_id: str
    answer: str
    thread_id: str

@router.post("/start")
async def start_interview(
    request: StartInterviewRequest
):
    try:
        domain = get_interview_domain(request.user_id)

        graph = build_interview_graph()

        # initial_state = {
        #     "user_id": request.user_id,
        #     "domain": domain,
        #     "question_number": 0,
        #     "conversation_history": [],
        #     "status": "starting",
        # }

        thread_id = str(uuid.uuid4())

        config = {
            "configurable": {
                "thread_id": thread_id
            }
        }

        initial_state = {
            "user_id": request.user_id,
            "domains": domain,
            "question_number": 0,
            "conversation_history": [],
            "status": "starting",
            "thread_id": thread_id,
            "invocation_type": "start",
        }


        result = graph.invoke(
            initial_state,
            config=config
        )

        return {
            "success": True,
            "session_id": result.get("session_id"),
            "domain": domain,
            "thread_id": thread_id,
            "current_question": result.get("current_question"),
            "question_id": result.get("question_id"),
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

        return {
            "success": True,
            "session_id": request.session_id,
            "question_id": result.get("question_id"),
            "current_question": result.get("current_question"),
            "follow_up_question": result.get("follow_up_question"),
            "should_follow_up": result.get("should_follow_up"),
            "technical_accuracy": result.get("technical_accuracy"),
            "clarity_score": result.get("clarity_score"),
            "feedback": result.get("feedback"),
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