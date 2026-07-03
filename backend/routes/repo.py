from fastapi import APIRouter
from pydantic import BaseModel
from services.github_service import clone_repo

router = APIRouter()


class RepoRequest(BaseModel):
    repo_url: str


@router.post("/analyze")
def analyze_repo(data: RepoRequest):

    path = clone_repo(data.repo_url)

    return {
        "message": "Repo cloned successfully",
        "path": path
    }