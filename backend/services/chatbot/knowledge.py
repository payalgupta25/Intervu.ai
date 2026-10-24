"""Compact, PDF-backed product knowledge plus strictly user-scoped account context."""

from collections import Counter
from pathlib import Path
import json
import logging
import math
import re

import fitz

from config import supabase

logger = logging.getLogger(__name__)
PROJECT_ROOT = Path(__file__).resolve().parents[3]
PRODUCT_PDF = PROJECT_ROOT / "output" / "pdf" / "IntervuAI_Codebase_Architecture_and_Feature_Reference.pdf"
CHUNK_CHARS = 1250
CHUNK_OVERLAP = 140
MAX_RETRIEVED_CHUNKS = 4
MAX_CHUNK_CONTEXT_CHARS = 1050
TOKEN_RE = re.compile(r"[a-z0-9+#.]{2,}", re.I)
STOPWORDS = set("a an the and or but is are was were be been being to of in on for from with about how what where when why can could do does did i me my mine we our you your it this that these those all any there their have has had tell explain show give get find list".split())

PRODUCT_TERMS = set("intervu website app dashboard profile resume upload practice skill repo repository project analysis report pro upgrade pricing cost payment architecture backend frontend fastapi supabase database chatbot interview session voice mock question evaluation feature account settings navigation deploy deployed ai integrated pricing plan pdf knowledge api".split())
EXPANSIONS = {
    "resume": "cv profile upload parsed resume_data",
    "repo": "repository github analysis repo analyzer",
    "repositories": "repository github analysis repo analyzer",
    "project": "projects resume normalized projects",
    "pro": "upgrade pricing features interview voice technical",
    "price": "pricing payment checkout subscription free cost",
    "cost": "pricing payment checkout subscription free cost",
    "architecture": "frontend backend fastapi supabase workflow database",
    "database": "supabase postgres table storage persistence",
    "interview": "session technical questions evaluation follow-up voice score",
    "feature": "features pro practice interview analyzer",
}


def _tokens(text):
    return [t.lower() for t in TOKEN_RE.findall(str(text)) if t.lower() not in STOPWORDS]


def _split_chunks(text, page_number):
    text = re.sub(r"\s+", " ", text).strip()
    chunks = []
    start = 0
    while start < len(text):
        end = min(len(text), start + CHUNK_CHARS)
        if end < len(text):
            boundary = text.rfind(" ", start + CHUNK_CHARS // 2, end)
            if boundary > start:
                end = boundary
        part = text[start:end].strip()
        if len(part) >= 80:
            chunks.append({"page": page_number, "text": part, "tokens": Counter(_tokens(part))})
        if end >= len(text):
            break
        start = max(start + 1, end - CHUNK_OVERLAP)
    return chunks


def _load_pdf_chunks():
    if not PRODUCT_PDF.is_file():
        logger.warning("Product knowledge PDF is missing: %s", PRODUCT_PDF)
        return []
    try:
        chunks = []
        with fitz.open(PRODUCT_PDF) as document:
            for index, page in enumerate(document, start=1):
                chunks.extend(_split_chunks(page.get_text("text"), index))
        for chunk in chunks:
            chunk["length"] = sum(chunk["tokens"].values())
        return chunks
    except Exception:
        logger.exception("Unable to load product knowledge PDF")
        return []


# The small reference PDF is extracted once per backend process; no request-time file I/O,
# embedding service, vector database, or schema change is needed.
_PDF_CHUNKS = _load_pdf_chunks()
_DOC_FREQUENCY = Counter(token for chunk in _PDF_CHUNKS for token in chunk["tokens"])
_AVG_LENGTH = (sum(c["length"] for c in _PDF_CHUNKS) / len(_PDF_CHUNKS)) if _PDF_CHUNKS else 1


def _query_tokens(query):
    base = _tokens(query)
    expanded = list(base)
    for token in base:
        expanded.extend(_tokens(EXPANSIONS.get(token, "")))
    return Counter(expanded)


def _score(chunk, query_terms):
    score = 0.0
    length = chunk["length"] or 1
    count = len(_PDF_CHUNKS)
    for term, query_count in query_terms.items():
        frequency = chunk["tokens"].get(term, 0)
        if not frequency:
            continue
        df = _DOC_FREQUENCY.get(term, 0)
        inverse = math.log(1 + (count - df + 0.5) / (df + 0.5))
        denominator = frequency + 1.2 * (0.25 + 0.75 * length / _AVG_LENGTH)
        score += inverse * frequency * 2.2 / denominator * min(query_count, 2)
    return score


def is_product_question(message):
    words = set(_tokens(message))
    return bool(words & PRODUCT_TERMS)


def retrieve_product_knowledge(message, limit=MAX_RETRIEVED_CHUNKS):
    """Return only the best matching source passages, labeled with their PDF page."""
    if not _PDF_CHUNKS or not is_product_question(message):
        return ""
    terms = _query_tokens(message)
    ranked = sorted((( _score(chunk, terms), chunk) for chunk in _PDF_CHUNKS), key=lambda row: row[0], reverse=True)
    selected, used_pages = [], set()
    for score, chunk in ranked:
        if score <= 0 or chunk["page"] in used_pages:
            continue
        selected.append((score, chunk))
        used_pages.add(chunk["page"])
        if len(selected) >= limit:
            break
    return "\n\n".join(
        f"[Product reference PDF, page {chunk['page']}] {chunk['text'][:MAX_CHUNK_CONTEXT_CHARS]}"
        for _, chunk in selected
    )


def _is_personal_question(message):
    text = message.lower()
    return bool(re.search(r"\b(my|mine|i have|i analyzed|i analysed|i uploaded|my account|my profile|my resume|my repo|my project|my analysis)\b", text))


def _compact(value, limit=5000):
    try:
        text = json.dumps(value, ensure_ascii=False, default=str)
    except (TypeError, ValueError):
        text = str(value)
    return text[:limit]


def _user_records_context(user_id, message):
    parts = []
    words = set(_tokens(message))
    try:
        if words & {"resume", "profile", "project", "projects", "experience", "skills", "education"}:
            rows = (supabase.table("resume_data").select("parsed_json, resume_text")
                    .eq("user_id", user_id).limit(1).execute().data or [])
            if rows:
                row = rows[0]
                if row.get("parsed_json"):
                    parts.append("This user's saved parsed resume: " + _compact(row["parsed_json"], 7000))
                elif row.get("resume_text"):
                    parts.append("This user's saved resume text: " + str(row["resume_text"])[:5000])
        if words & {"repo", "repository", "repositories", "project", "projects", "analysis", "analyses", "analyzed", "analysed"}:
            rows = (supabase.table("repo_analyses").select("repo_url, analysis_data, created_at")
                    .eq("user_id", user_id).order("created_at", desc=True).limit(8).execute().data or [])
            if rows:
                # Preserve every URL in the bounded inventory, while including only a small
                # amount of detail per analysis to keep prompts fast and predictable.
                inventory = [{"repo_url": row.get("repo_url"), "created_at": row.get("created_at"),
                              "analysis": row.get("analysis_data")} for row in rows]
                parts.append("This user's saved repository analyses (newest 8): " + _compact(inventory, 10000))
    except Exception:
        logger.exception("Unable to retrieve user-scoped chatbot records")
    return "\n\n".join(parts)


def build_chat_knowledge_context(user_id, message):
    parts = []
    product = retrieve_product_knowledge(message)
    if product:
        parts.append("Relevant product knowledge from the codebase reference PDF:\n" + product)
    if _is_personal_question(message):
        personal = _user_records_context(user_id, message)
        if personal:
            parts.append("Relevant data retrieved only for the authenticated user:\n" + personal)
    return "\n\n".join(parts)


def resolve_fast_answer(user_id, message):
    """Answer repository inventory requests directly from the authenticated user's rows."""
    normalized = message.lower()
    asks_inventory = any(term in normalized for term in ("all repo", "all repos", "all repositories", "repositories have i", "repos have i", "repo analyses", "repo analysis", "repositories i analyzed", "repositories i analysed", "projects i analyzed", "projects i analysed"))
    if not asks_inventory:
        return None
    try:
        rows = (supabase.table("repo_analyses").select("repo_url, created_at")
                .eq("user_id", user_id).order("created_at", desc=True).limit(50).execute().data or [])
    except Exception:
        logger.exception("Could not load user's repository inventory")
        return None
    if not rows:
        return "I couldn't find any repository analyses saved to your account yet."
    lines = [f"You have {len(rows)} saved repository analysis{'es' if len(rows) != 1 else ''}:"]
    lines.extend(f"- {row.get('repo_url', 'Repository URL unavailable')}" for row in rows)
    return "\n".join(lines)
