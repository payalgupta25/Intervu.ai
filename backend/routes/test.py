import traceback
from fastapi import APIRouter

from services.knowledge_builder.concept_graph import build_concept_graph
from services.knowledge_builder.skill_expander import expand_resume_skills
from services.knowledge_builder.interview_sources import discover_interview_sources
from services.knowledge_builder.interview_ques import extract_interview_questions
from services.knowledge_builder.interview_all import build_interview_bank
from services.knowledge_builder.graph_ques import generate_questions

router = APIRouter(
    prefix="/test",
    tags=["Testing"]
)

from fastapi import APIRouter, HTTPException

router = APIRouter(
    prefix="/test",
    tags=["Testing"]
)

@router.get("/questions/{skill:path}")
def questions(skill: str):
    print(f"--> [QUESTIONS] Starting graph generation for: {skill}")
    
    try:
        graph = build_concept_graph(skill)
        print("--> [QUESTIONS] Concept graph complete")

        if not graph or "concepts" not in graph:
            return {"error": "Invalid or empty graph generated."}

        print("--> [QUESTIONS] Starting question generation from graph...")
        questions_data = generate_questions(graph)
        print("--> [QUESTIONS] Question generation complete!")
        
        return questions_data

    except Exception as e:
        print("\n" + "🔥"*20 + " ENDPOINT CRASH " + "🔥"*20)
        traceback.print_exc()
        print("🔥"*50 + "\n")
        raise HTTPException(
            status_code=500, 
            detail=f"Failed during graph question generation: {str(e)}"
        )

@router.get("/all/{user_id}")
def all(user_id: str):
    return build_interview_bank(user_id)

@router.get("/interview/{skill:path}")
def interview(skill: str):
    print("Step 1: Discovering sources")
    sources = discover_interview_sources(skill)

    if not sources:
        return {"error": "No interview sources found."}

    source = sources[0]
    print("Step 2: Selected source ->", source)

    # Extract questions
    result = extract_interview_questions(source)
    
    # Check if scraping returned empty/blocked response
    if not result or (isinstance(result, dict) and not result.get("questions")):
        print("⚠️ Warning: Scraping extracted 0 questions from source.")
        return {
            "source": source,
            "questions": [],
            "message": "Failed to scrape questions from source URL (Anti-bot block or structure change)."
        }

    return result

@router.get("/interviewlinks/{skill}")
def interviewlinks(skill: str):
    return discover_interview_sources(skill)

@router.get("/expand/{user_id}")
def expand(user_id: str):
    return expand_resume_skills(user_id)


@router.get("/graph/{skill}")
def graph(skill: str):
    return build_concept_graph(skill)

