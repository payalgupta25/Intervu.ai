# backend/services/knowledge_builder/interview_sources.py
from tavily import TavilyClient
import os
import logging
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger(__name__)

INTERVIEW_QUERIES = [
    "{skill} interview questions",
    "{skill} interview questions geeksforgeeks",
    "{skill} interview questions interviewbit",
]

PREFERRED_DOMAINS = [
    "geeksforgeeks.org",
    "interviewbit.com",
    "roadmap.sh",
]


def discover_interview_sources(skill: str):
    api_key = os.getenv("TAVILY_API_KEY", "").strip()
    if not api_key:
        logger.warning("TAVILY_API_KEY is not configured; skipping optional web sources.")
        return []
    client = TavilyClient(api_key=api_key)
    sources = []

    for query in INTERVIEW_QUERIES:

        result = client.search(
            query=query.format(skill=skill),
            max_results=20
        )

        if not result.get("results"):
            continue

        for item in result["results"]:

            url = item["url"].lower()

            if any(domain in url for domain in PREFERRED_DOMAINS):

                if url not in [s["url"] for s in sources]:

                    sources.append({
                        "title": item["title"],
                        "url": item["url"]
                    })

                break

    return sources
