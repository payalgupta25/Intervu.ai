"""Shared, read-only data lookups used by the chat agent and MCP server."""

import json

from config import supabase
from .knowledge import retrieve_product_knowledge


def search_user_resume(user_id: str, query: str) -> str:
    """Return the signed-in user's saved resume details for a focused question."""
    response = (supabase.table("resume_data").select("parsed_json, resume_text")
                .eq("user_id", user_id).limit(1).execute())
    rows = response.data or []
    if not rows:
        return "No resume has been saved to this user's account."
    row = rows[0]
    content = row.get("parsed_json") or row.get("resume_text") or ""
    if not content:
        return "The saved resume has no readable content."
    if not isinstance(content, str):
        content = json.dumps(content, ensure_ascii=False, default=str)
    return content[:7000]


def search_user_repositories(user_id: str, query: str) -> str:
    """Return recent repository analyses belonging only to the signed-in user."""
    response = (supabase.table("repo_analyses").select("repo_url, analysis_data, created_at")
                .eq("user_id", user_id).order("created_at", desc=True).limit(5).execute())
    rows = response.data or []
    if not rows:
        return "No repository analyses have been saved to this user's account."
    return json.dumps(rows, ensure_ascii=False, default=str)[:9000]


def search_intervu_help(query: str) -> str:
    """Find relevant product guidance from Intervu.ai's reference material."""
    # Two best-matching passages are enough for the agent and keep MCP results readable.
    result = retrieve_product_knowledge(query, limit=2)
    return result or "The product reference does not contain a relevant answer."
