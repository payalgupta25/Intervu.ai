from config import supabase

from services.knowledge_builder.skill_expander import get_resume_skills

from services.knowledge_builder.concept_graph import (
    build_concept_graph
)

from services.knowledge_builder.graph_ques import (
    generate_questions
)

from services.knowledge_builder.interview_sources import (
    discover_interview_sources
)

from services.knowledge_builder.interview_ques import (
    extract_interview_questions
)

from services.knowledge_builder.merge_questions import (
    merge_questions
)


def build_knowledge_pipeline(user_id: str):

    skills = get_resume_skills(user_id)

    results = []

    for skill in skills:

        print(f"\n========== {skill} ==========")

        try:

            # -------------------------
            # Concept Graph
            # -------------------------

            print("Building concept graph...")

            concept_graph = build_concept_graph(skill)

            # -------------------------
            # Graph Questions
            # -------------------------

            print("Generating graph questions...")

            graph_bank = generate_questions(
                concept_graph
            )

            graph_questions = graph_bank.get(
                "questions",
                []
            )

            # -------------------------
            # Interview Questions
            # -------------------------

            print("Finding interview source...")

            interview_questions = []

            sources = discover_interview_sources(
                skill
            )

            if sources:

                interview_bank = extract_interview_questions(
                    sources[0]
                )

                interview_questions = interview_bank.get(
                    "questions",
                    []
                )

            # -------------------------
            # Merge
            # -------------------------

            print("Merging...")

            merged_questions = merge_questions(
                graph_questions,
                interview_questions
            )

            # -------------------------
            # Save
            # -------------------------

            print("Saving...")

            supabase.table(
                "skill_knowledge"
            ).upsert({

                "user_id": user_id,

                "skill_name": skill,

                "concept_graph": concept_graph,

                "graph_questions": graph_questions,

                "interview_questions": interview_questions,

                "merged_questions": merged_questions

            }).execute()

            results.append({

                "skill": skill,

                "questions": len(merged_questions),

                "status": "success"

            })

            print("Done")

        except Exception as e:

            print(skill, e)

            results.append({

                "skill": skill,

                "status": "failed",

                "error": str(e)

            })

    return {

        "processed": len(results),

        "results": results

    }