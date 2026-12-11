"""Read-through cache for skill concept graphs."""

import logging

from config import supabase
from services.knowledge_builder.concept_graph import build_concept_graph

logger = logging.getLogger(__name__)


def canonicalize_skill(skill: str) -> str:
    return str(skill or "").strip().lower()


def get_or_create_knowledge_graph(skill: str) -> dict:
    """Return a saved concept graph, generating and saving it when absent."""
    skill_key = canonicalize_skill(skill)
    if not skill_key:
        raise ValueError("A skill name is required to build its knowledge graph.")

    result = (
        supabase.table("skill_knowledge")
        .select("skill_name, knowledge_graph, question_bank, sources")
        .eq("skill_name", skill_key)
        .limit(1)
        .execute()
    )
    existing = (getattr(result, "data", None) or [None])[0]
    if existing and existing.get("knowledge_graph"):
        return existing["knowledge_graph"]

    logger.info("Building concept graph for %s", skill_key)
    graph = build_concept_graph(skill_key)
    if not isinstance(graph, dict) or not graph.get("concepts"):
        raise ValueError(f"Could not build a knowledge graph for '{skill_key}'.")

    # Preserve an existing practice bank if this row was created by another
    # flow before its graph was available.
    row = {
        "skill_name": skill_key,
        "knowledge_graph": graph,
        "sources": (existing or {}).get("sources") or [],
        "question_bank": (existing or {}).get("question_bank") or {},
    }
    supabase.table("skill_knowledge").upsert(
        row, on_conflict="skill_name"
    ).execute()
    return graph
