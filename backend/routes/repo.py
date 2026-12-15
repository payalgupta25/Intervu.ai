import json
import logging
import re
from urllib.parse import urlsplit

from fastapi import APIRouter, Header, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel, field_validator

from config import supabase
from services.auth import AuthenticationError, get_authenticated_user_id
from services.github_service import clone_repo
from services.repo_analyzer_llm import analyze_repo_structure_stream

logger = logging.getLogger(__name__)
router = APIRouter()


def format_sse(payload: dict) -> str:
    return f"data: {json.dumps(payload)}\n\n"


class RepoRequest(BaseModel):
    repo_url: str
    user_id: str

    @field_validator("repo_url")
    @classmethod
    def validate_public_github_repo(cls, value: str) -> str:
        value = value.strip()
        parsed = urlsplit(value)
        if (
            parsed.scheme != "https"
            or (parsed.hostname or "").lower() != "github.com"
            or parsed.username
            or parsed.password
            or parsed.port
            or parsed.query
            or parsed.fragment
        ):
            raise ValueError("Enter a public GitHub repository URL using https://github.com/owner/repository")

        parts = [part for part in parsed.path.strip("/").split("/") if part]
        if len(parts) != 2:
            raise ValueError("Enter the repository root URL, not a branch or subfolder URL")
        owner, repository = parts
        repository = repository.removesuffix(".git")
        if not re.fullmatch(r"[A-Za-z0-9-]{1,39}", owner) or not re.fullmatch(r"[A-Za-z0-9_.-]{1,100}", repository):
            raise ValueError("The GitHub owner or repository name is invalid")
        return f"https://github.com/{owner}/{repository}"

    @field_validator("user_id")
    @classmethod
    def validate_user_id(cls, value: str) -> str:
        value = value.strip()
        if not value or value.lower() in {"undefined", "null"}:
            raise ValueError("A valid user ID is required")
        return value


@router.post("/analyze/stream")
def analyze_repo_stream(
    request: RepoRequest,
    authorization: str | None = Header(default=None),
):
    try:
        authenticated_user_id = get_authenticated_user_id(authorization)
    except AuthenticationError as exc:
        raise HTTPException(status_code=401, detail=str(exc)) from exc
    if authenticated_user_id != request.user_id:
        raise HTTPException(status_code=403, detail="User identity does not match the active session")

    def event_generator():
        try:
            yield format_sse({"type": "progress", "message": "Validating repository request..."})

            count_response = (
                supabase.table("repo_analyses")
                .select("id", count="exact")
                .eq("user_id", authenticated_user_id)
                .execute()
            )
            if count_response.count is not None and count_response.count >= 5:
                yield format_sse({"type": "error", "message": "Repository limit reached. Delete an existing analysis before adding another."})
                return

            yield format_sse({"type": "progress", "message": f"Shallow-cloning {request.repo_url}..."})
            try:
                raw_files = clone_repo(request.repo_url)
            except Exception:
                logger.exception("Could not clone repository %s", request.repo_url)
                yield format_sse({"type": "error", "message": "Could not clone this repository. Confirm that it is public and try again."})
                return

            if not raw_files:
                yield format_sse({"type": "error", "message": "No supported source or configuration files were found."})
                return

            yield format_sse({"type": "progress", "message": f"Extracted {len(raw_files)} source and configuration files. Starting AI analysis..."})

            analysis_data = None
            failed_batches = 0
            for update in analyze_repo_structure_stream(raw_files):
                try:
                    event_data = update.removeprefix("data: ").strip()
                    event = json.loads(event_data)
                except (json.JSONDecodeError, AttributeError):
                    logger.warning("Ignoring malformed repository analysis event")
                    continue

                if event.get("type") == "analysis_result":
                    payload = event.get("data") or {}
                    analysis_data = payload.get("repository_deep_analysis")
                    failed_batches = int(payload.get("failed_batches", 0))
                elif event.get("type") == "error":
                    yield format_sse(event)
                    return
                else:
                    yield update

            if not isinstance(analysis_data, list) or not analysis_data:
                yield format_sse({"type": "error", "message": "The model returned no repository analysis. Nothing was saved; please retry."})
                return

            question_count = sum(
                len(item.get("interview_questions") or [])
                for item in analysis_data
                if isinstance(item, dict) and isinstance(item.get("interview_questions"), list)
            )
            if question_count == 0:
                yield format_sse({"type": "error", "message": "The analysis contained no practice questions. Nothing was saved; please retry."})
                return

            yield format_sse({"type": "progress", "message": "Saving analysis and questions to your repository vault..."})
            insert_response = supabase.table("repo_analyses").insert({
                "user_id": authenticated_user_id,
                "repo_url": request.repo_url,
                "analysis_data": analysis_data,
            }).execute()
            if not insert_response.data:
                raise RuntimeError("Database did not return the saved repository analysis")

            partial = failed_batches > 0
            message = "Repository saved with partial analysis." if partial else "Repository analysis is ready."
            yield format_sse({
                "type": "complete",
                "message": message,
                "data": {
                    "data_id": insert_response.data[0]["id"],
                    "question_count": question_count,
                    "partial": partial,
                    "failed_batches": failed_batches,
                },
            })
        except Exception:
            logger.exception("Repository analysis request failed for user %s", authenticated_user_id)
            yield format_sse({"type": "error", "message": "Repository analysis failed before it could be saved. Please retry."})

    return StreamingResponse(
        event_generator(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache, no-transform",
            "X-Accel-Buffering": "no",
        },
    )
