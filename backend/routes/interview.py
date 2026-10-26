from fastapi import APIRouter
from config import supabase
from fastapi import HTTPException
from services.resume_skills import extract_resume_skills, is_skills_heading

router = APIRouter(
    prefix="/interview",
    tags=["Interview"]
)

@router.get("/{user_id}")
def get_interview_dashboard(user_id: str):

    result = (
        supabase
        .table("resume_data")
        .select("parsed_json")
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    resume = result.data[0] if result.data else None

    if not resume:
        raise HTTPException(
            status_code=404,
            detail="Resume not found"
        )

    parsed_json = resume["parsed_json"]

    preparation_tree = []

    # ---------- Skills ----------
    skills = extract_resume_skills(parsed_json)

    if skills:
        preparation_tree.append({
            "type": "skills",
            "title": "Skills",
            "children": [
                {
                    "id": skill,
                    "title": skill
                }
                for skill in skills
            ]
        })


    # ---------- Projects ----------
    projects = parsed_json.get("normalized", {}).get("projects", [])

    if projects:
        preparation_tree.append({
            "type": "projects",
            "title": "Projects",
            "children": [
                {
                    "id": project["name"],
                    "title": project["name"]
                }
                for project in projects
            ]
        })


    # ---------- Everything else ----------
    for key, value in parsed_json.get("normalized", {}).items():

        if key == "projects" or is_skills_heading(key):
            continue

        if isinstance(value, list) and value:

            preparation_tree.append({
                "type": key,
                "title": key.replace("_", " ").title(),
                "children": value
            })

    return preparation_tree
