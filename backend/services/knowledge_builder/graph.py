from time import perf_counter
from typing import TypedDict

from langgraph.graph import END, START, StateGraph

from config import supabase
from services.knowledge_builder.graph_ques import generate_questions
from services.knowledge_builder.interview_ques import extract_from_sources
from services.knowledge_builder.interview_sources import discover_interview_sources
from services.knowledge_builder.knowledge_graph_cache import get_or_create_knowledge_graph
from services.knowledge_builder.merge_questions import merge_question_banks


class KnowledgeState(TypedDict, total=False):
    skill: str
    graph: dict
    graph_bank: dict
    sources: list
    website_bank: dict
    merged_bank: dict


def build_graph_node(state: KnowledgeState):
    started = perf_counter()
    print("[DEBUG 2] Calling build_concept_graph...")
    graph = get_or_create_knowledge_graph(state["skill"])
    print(f"[DEBUG 2 SUCCESS] Graph generated in {perf_counter() - started:.2f}s.")
    return {"graph": graph}


def graph_questions_node(state: KnowledgeState):
    started = perf_counter()
    print("[DEBUG 3] Calling generate_questions...")
    graph_bank = generate_questions(state["graph"])
    print(f"[DEBUG 3 SUCCESS] Graph questions generated in {perf_counter() - started:.2f}s.")
    return {"graph_bank": graph_bank}


def discover_sources_node(state: KnowledgeState):
    started = perf_counter()
    print("[DEBUG 4] Calling discover_interview_sources...")
    sources = discover_interview_sources(state["skill"]) or []
    print(f"[DEBUG 4] Discovered {len(sources)} interview sources in {perf_counter() - started:.2f}s.")
    return {"sources": sources}


def extract_sources_node(state: KnowledgeState):
    started = perf_counter()
    skill = state["skill"]
    sources = state.get("sources", [])
    website_bank = {"technology": skill, "questions": []}
    if sources:
        print(f"[DEBUG 4] Extracting from {len(sources)} sources...")
        try:
            website_bank = extract_from_sources(sources)
        except Exception as exc:
            print(f"[DEBUG 4 WARNING] Website question extraction failed: {exc}")
    website_question_count = len(website_bank.get("questions") or [])
    print(
        f"[DEBUG 4 {'SUCCESS' if website_question_count else 'WARNING'}] "
        f"Extracted {website_question_count} website questions from "
        f"{len(sources)} saved links in {perf_counter() - started:.2f}s."
    )
    return {"website_bank": website_bank}


def merge_and_save_node(state: KnowledgeState):
    skill = state["skill"]
    graph = state["graph"]
    sources = state.get("sources", [])
    print("[DEBUG 5] Merging banks...")
    merged_bank = merge_question_banks(
        state.get("graph_bank", {}), state.get("website_bank", {})
    )
    question_sources = {}
    for question in merged_bank.get("questions", []):
        source_name = question.get("source", "unknown")
        question_sources[source_name] = question_sources.get(source_name, 0) + 1
    print(f"[DEBUG 5 SUCCESS] Merged question counts: {question_sources}")

    row = {
        "skill_name": skill,
        "knowledge_graph": graph,
        "sources": sources,
        "question_bank": merged_bank,
    }
    try:
        print("[DEBUG 6] Upserting into Supabase...")
        supabase.table("skill_knowledge").upsert(
            row, on_conflict="skill_name"
        ).execute()
        print("[DEBUG 6 SUCCESS] Saved to DB.")
    except Exception as exc:
        print(f"[DEBUG 6 WARNING] Supabase save failed: {exc}")

    return {"merged_bank": merged_bank}


def build_knowledge_graph():
    graph = StateGraph(KnowledgeState)
    graph.add_node("build_graph", build_graph_node)
    graph.add_node("graph_questions", graph_questions_node)
    graph.add_node("discover_sources", discover_sources_node)
    graph.add_node("extract_sources", extract_sources_node)
    graph.add_node("merge_and_save", merge_and_save_node)

    # These branches run concurrently. Each branch keeps its own sequence.
    graph.add_edge(START, "build_graph")
    graph.add_edge("build_graph", "graph_questions")
    graph.add_edge(START, "discover_sources")
    graph.add_edge("discover_sources", "extract_sources")
    graph.add_edge(["graph_questions", "extract_sources"], "merge_and_save")
    graph.add_edge("merge_and_save", END)
    return graph.compile()


knowledge_graph = build_knowledge_graph()
