# # from config import supabase

# # from services.knowledge_builder.concept_graph import build_concept_graph
# # from services.knowledge_builder.graph_ques import generate_questions
# # from services.knowledge_builder.interview_sources import discover_interview_sources
# # from services.knowledge_builder.interview_ques import extract_from_sources
# # from services.knowledge_builder.merge_questions import merge_question_banks


# # def practice_skill(skill: str):

# #     # --------------------------------------------------
# #     # 1. Already generated?
# #     # --------------------------------------------------
# #     skill = skill.lower()
# #     existing = (
# #         supabase
# #         .table("skill_knowledge")
# #         .select("*")
# #         .ilike("skill_name", skill )
# #         .limit(1)
# #         .execute()
# #     )

# #     if existing.data:
# #         print("Loaded from DB")
# #         return existing.data[0]

# #     print("Generating new knowledge...")

# #     # --------------------------------------------------
# #     # 2. Concept Graph
# #     # --------------------------------------------------

# #     graph = build_concept_graph(skill)

# #     # --------------------------------------------------
# #     # 3. LLM Question Bank
# #     # --------------------------------------------------

# #     graph_bank = generate_questions(graph)

# #     # --------------------------------------------------
# #     # 4. Website Questions
# #     # --------------------------------------------------

# #     sources = discover_interview_sources(skill)

# #     website_bank = {
# #         "technology": skill,
# #         "questions": []
# #     }

# #     if sources:

# #         try:
# #             website_bank = extract_from_sources(
# #                 sources
# #             )

# #         except Exception as e:
# #             print(e)

# #     # --------------------------------------------------
# #     # 5. Merge
# #     # --------------------------------------------------

# #     merged_bank = merge_question_banks(
# #         graph_bank,
# #         website_bank
# #     )

# #     # --------------------------------------------------
# #     # 6. Store
# #     # --------------------------------------------------

# #     row = {

# #         "skill_name": skill,

# #         "knowledge_graph": graph,

# #         "sources": sources,

# #         "question_bank": merged_bank

# #     }

# #     (
# #         supabase
# #         .table("skill_knowledge")
# #         .insert(row)
# #         .execute()
# #     )

# #     print("Saved into DB")

# #     return row


# import logging
import re

# from config import supabase
from services.knowledge_builder.concept_graph import build_concept_graph
from services.knowledge_builder.graph_ques import generate_questions
from services.knowledge_builder.interview_sources import discover_interview_sources
from services.knowledge_builder.interview_ques import extract_from_sources
from services.knowledge_builder.merge_questions import merge_question_banks, stable_question_id

# logger = logging.getLogger(__name__)


def canonicalize_skill(skill: str) -> str:
    """
    Express.js
    Express JS
    expressjs

    ---> expressjs
    """
    print("1",skill)
    return re.sub(r"[^a-z0-9]", "", skill.strip().lower())


# def build_response(
#     *,
#     skill: str,
#     question_bank: dict,
#     sources: list,
#     cached: bool,
# ):
#     questions = []

#     if isinstance(question_bank, dict):
#         questions = question_bank.get("questions") or []

#     return {
#         "skill": skill,
#         "question_count": len(questions),
#         "cached": cached,
#         "generated": not cached,
#         "sources": sources,
#         "questions": questions,
#     }


# def practice_skill(skill: str):
    
#     skill_key = canonicalize_skill(skill)
#     if not skill_key:
#         raise ValueError("Invalid skill")

#     # ----------------------------------------------------
#     # 1. CACHE CHECK
#     # ----------------------------------------------------

#     print("key",skill_key)
#     existing = (
#         supabase
#         .table("skill_knowledge")
#         .select("question_bank,sources")
#         .eq("skill_name", skill_key)
#         .limit(1)
#         .execute()
#     )

#     if existing.data:

#         cached_row = existing.data[0]

#         question_bank = cached_row.get("question_bank") or {}

#         questions = question_bank.get("questions") or []

#         if questions:

#             logger.info(
#                 "Loaded '%s' from cache (%d questions)",
#                 skill_key,
#                 len(questions),
#             )

#             return build_response(
#                 skill=skill_key,
#                 question_bank=question_bank,
#                 sources=cached_row.get("sources", []),
#                 cached=True,
#             )

#         logger.warning(
#             "Cache exists but contains no questions. Regenerating..."
#         )

#     # ----------------------------------------------------
#     # 2. KNOWLEDGE GRAPH
#     # ----------------------------------------------------

#     logger.info("Generating knowledge graph...")

#     graph = build_concept_graph(skill_key)

#     # ----------------------------------------------------
#     # 3. GRAPH QUESTIONS
#     # ----------------------------------------------------

#     logger.info("Generating graph questions...")

#     graph_bank = generate_questions(graph)

#     # ----------------------------------------------------
#     # 4. WEBSITE QUESTIONS
#     # ----------------------------------------------------

#     website_bank = {
#         "technology": skill_key,
#         "questions": [],
#     }

#     sources = []

#     try:

#         sources = discover_interview_sources(skill_key) or []

#         logger.info(
#             "Found %d interview sources",
#             len(sources),
#         )

#         if sources:

#             website_bank = extract_from_sources(sources)

#             logger.info(
#                 "Extracted %d website questions",
#                 len(website_bank.get("questions", [])),
#             )

#     except Exception:

#         logger.exception(
#             "Website extraction failed for '%s'",
#             skill_key,
#         )

#     # ----------------------------------------------------
#     # 5. MERGE
#     # ----------------------------------------------------

#     merged_bank = merge_question_banks(
#         graph_bank,
#         website_bank,
#     )

#     merged_questions = merged_bank.get("questions", [])

#     logger.info(
#         "Merged question bank contains %d questions",
#         len(merged_questions),
#     )

#     # ----------------------------------------------------
#     # 6. SAVE
#     # ----------------------------------------------------

#     row = {

#         "skill_name": skill_key,

#         "knowledge_graph": graph,

#         "sources": sources,

#         "question_bank": merged_bank,

#     }

#     try:

#         (
#             supabase
#             .table("skill_knowledge")
#             .upsert(
#                 row,
#                 on_conflict="skill_name",
#             )
#             .execute()
#         )

#         logger.info("Saved '%s' into database", skill_key)

#     except Exception:

#         logger.exception(
#             "Failed to save '%s'",
#             skill_key,
#         )

#     # ----------------------------------------------------
#     # 7. RESPONSE
#     # ----------------------------------------------------

#     return build_response(
#         skill=skill_key,
#         question_bank=merged_bank,
#         sources=sources,
#         cached=False,
#     )

# backend/services/knowledge_builder/practice_skill.py
import traceback
import logging
from time import perf_counter
from services.observability import langsmith_trace
from fastapi import HTTPException
from config import supabase
from services.knowledge_builder.graph import knowledge_graph

logger = logging.getLogger(__name__)


def canonicalize_skill(skill: str) -> str:
    """Normalizes the input skill string (lowercase, trim spaces)."""
    return skill.strip().lower()


def _question_bank_with_ids(question_bank: dict) -> dict:
    """Add stable IDs when reading banks generated before IDs were persisted."""
    bank = dict(question_bank or {})
    questions = bank.get("questions") or []
    bank["questions"] = [
        {
            **question,
            "question_id": stable_question_id(str(question.get("question") or "").strip()),
        }
        for question in questions
        if isinstance(question, dict) and str(question.get("question") or "").strip()
    ]
    bank["total_questions"] = len(bank["questions"])
    return bank


def get_cached_practice_skill(skill: str):
    """Return the cached response, or None when generation is needed."""
    skill_key = canonicalize_skill(skill)
    existing = (
        supabase.table("skill_knowledge")
        .select("question_bank, sources")
        .eq("skill_name", skill_key)
        .limit(1)
        .execute()
    )
    if not existing.data:
        return None
    row = existing.data[0]
    question_bank = _question_bank_with_ids(row.get("question_bank") or {})
    if not question_bank.get("questions"):
        return None
    return {
        "skill_name": skill,
        "question_bank": question_bank,
        "sources": row.get("sources", []),
        "cached": True,
    }


def practice_skill(skill: str):
    started = perf_counter()
    skill_key = canonicalize_skill(skill)
    print(f"\n--- DEBUG START FOR SKILL: {skill_key} ---")

    # 1. CACHE CHECK
    try:
        print("[DEBUG 1] Checking Supabase Cache...")
        cached_response = get_cached_practice_skill(skill_key)
        if cached_response:
            print("[DEBUG 1 SUCCESS] Found in cache.")
            return cached_response
    except Exception as cache_err:
        print(f"[DEBUG 1 WARNING] Cache query failed: {cache_err}")

    try:
        with langsmith_trace("skill_question_generation", tags=["langgraph", "question-generation"]):
            result = knowledge_graph.invoke({"skill": skill_key})
        merged_bank = result["merged_bank"]
        print(f"[DEBUG] Knowledge graph workflow completed in {perf_counter() - started:.2f}s.")
    except Exception as e:
        print("\n❌ CRASH IN KNOWLEDGE GRAPH:")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Question generation failed: {str(e)}")

    print("--- DEBUG END SUCCESS ---\n")
    return {
        "skill_name": skill,
        "question_bank": _question_bank_with_ids(merged_bank),
        "sources": result.get("sources", []),
        "cached": False
    }


def practice_skill_events(skill: str):
    """Yield LangGraph task progress and the final question bank for SSE clients."""
    skill_key = canonicalize_skill(skill)
    try:
        cached_response = get_cached_practice_skill(skill_key)
        if cached_response:
            yield {"type": "complete", "data": cached_response}
            return

        result = {}
        with langsmith_trace("skill_question_generation", tags=["langgraph", "question-generation"]):
            for event in knowledge_graph.stream(
                {"skill": skill_key}, stream_mode="debug"
            ):
                event_type = event.get("type")
                payload = event.get("payload", {})
                if event_type == "task":
                    yield {"type": "node_started", "node": payload.get("name")}
                elif event_type == "task_result":
                    node = payload.get("name")
                    result.update(payload.get("result") or {})
                    yield {"type": "node_completed", "node": node}

        yield {
            "type": "complete",
            "data": {
                "skill_name": skill,
                "question_bank": _question_bank_with_ids(result.get("merged_bank", {})),
                "sources": result.get("sources", []),
                "cached": False,
            },
        }
    except Exception as exc:
        logger.exception("Question generation graph failed for %s", skill_key)
        yield {"type": "error", "message": str(exc)}
