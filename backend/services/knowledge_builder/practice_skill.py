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
from services.knowledge_builder.merge_questions import merge_question_banks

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
from fastapi import HTTPException
from config import supabase

# Import all dependency functions relative to knowledge_builder
from services.knowledge_builder.concept_graph import build_concept_graph
from services.knowledge_builder.graph_ques import generate_questions
from services.knowledge_builder.interview_sources import discover_interview_sources
from services.knowledge_builder.interview_ques import extract_from_sources
from services.knowledge_builder.merge_questions import merge_question_banks

logger = logging.getLogger(__name__)


def canonicalize_skill(skill: str) -> str:
    """Normalizes the input skill string (lowercase, trim spaces)."""
    return skill.strip().lower()


def practice_skill(skill: str):
    skill_key = canonicalize_skill(skill)
    print(f"\n--- DEBUG START FOR SKILL: {skill_key} ---")

    # 1. CACHE CHECK
    try:
        print("[DEBUG 1] Checking Supabase Cache...")
        existing = (
            supabase
            .table("skill_knowledge")
            .select("question_bank, sources")
            .eq("skill_name", skill_key)
            .limit(1)
            .execute()
        )
        if existing.data and (existing.data[0].get("question_bank") or {}).get("questions"):
            print("[DEBUG 1 SUCCESS] Found in cache.")
            return {
                "skill_name": skill,
                "question_bank": existing.data[0].get("question_bank"),
                "sources": existing.data[0].get("sources", []),
                "cached": True
            }
    except Exception as cache_err:
        print(f"[DEBUG 1 WARNING] Cache query failed: {cache_err}")

    # 2. CONCEPT GRAPH
    try:
        print("[DEBUG 2] Calling build_concept_graph...")
        graph = build_concept_graph(skill_key)
        print("[DEBUG 2 SUCCESS] Graph generated.")
    except Exception as e:
        print("\n❌ CRASH IN STEP 2 (build_concept_graph):")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Graph generation failed: {str(e)}")

    # 3. GRAPH QUESTIONS
    try:
        print("[DEBUG 3] Calling generate_questions...")
        graph_bank = generate_questions(graph)
        print("[DEBUG 3 SUCCESS] Graph questions generated.")
    except Exception as e:
        print("\n❌ CRASH IN STEP 3 (generate_questions):")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"LLM question generation failed: {str(e)}")

    # 4. WEBSITE QUESTIONS
    sources = []
    website_bank = {"technology": skill_key, "questions": []}
    try:
        print("[DEBUG 4] Calling discover_interview_sources...")
        sources = discover_interview_sources(skill_key) or []
        if sources:
            print(f"[DEBUG 4] Extracting from {len(sources)} sources...")
            website_bank = extract_from_sources(sources)
        print("[DEBUG 4 SUCCESS] Website scraping finished.")
    except Exception as e:
        print(f"[DEBUG 4 WARNING] Scraping failed, skipping: {e}")
        traceback.print_exc()

    # 5. MERGE
    try:
        print("[DEBUG 5] Merging banks...")
        merged_bank = merge_question_banks(graph_bank, website_bank)
        print("[DEBUG 5 SUCCESS] Merged.")
    except Exception as e:
        print("\n❌ CRASH IN STEP 5 (merge_question_banks):")
        traceback.print_exc()
        raise HTTPException(status_code=500, detail=f"Merge failed: {str(e)}")

    # 6. DB SAVE
    row = {
        "skill_name": skill_key,
        "knowledge_graph": graph,
        "sources": sources,
        "question_bank": merged_bank,
    }
    try:
        print("[DEBUG 6] Upserting into Supabase...")
        supabase.table("skill_knowledge").upsert(row, on_conflict="skill_name").execute()
        print("[DEBUG 6 SUCCESS] Saved to DB.")
    except Exception as e:
        print(f"[DEBUG 6 WARNING] Supabase save failed: {e}")
        traceback.print_exc()

    print("--- DEBUG END SUCCESS ---\n")
    return {
        "skill_name": skill,
        "question_bank": merged_bank,
        "sources": sources,
        "cached": False
    }