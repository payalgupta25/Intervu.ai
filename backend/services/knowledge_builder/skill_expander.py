from config import supabase

from services.knowledge_builder.concept_graph import build_concept_graph


def expand_resume_skills(user_id: str):

    result = (
        supabase
        .table("resume_data")
        .select("parsed_json")
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    if not result.data:
        return []

    parsed_json = result.data[0]["parsed_json"]

    skills = parsed_json.get("skills", [])

    graphs = []

    for skill in skills:

        print(f"Building graph for {skill}")

        graph = build_concept_graph(skill)

        graphs.append(graph)

    return graphs