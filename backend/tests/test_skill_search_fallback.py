import unittest
from unittest.mock import patch

from tavily.errors import InvalidAPIKeyError
from services.knowledge_builder import graph, interview_sources


class SkillSearchFallbackTests(unittest.TestCase):
    def test_invalid_search_key_does_not_abort_question_generation(self):
        bank = {"questions": [{"question": "Explain Python generators."}]}
        with (
            patch.object(graph, "build_concept_graph", return_value={"skill": "Python"}),
            patch.object(graph, "generate_questions", return_value=bank),
            patch.object(graph, "discover_interview_sources", side_effect=InvalidAPIKeyError("Unauthorized")),
            patch.object(graph, "extract_from_sources") as extract,
            patch.object(graph, "merge_question_banks", return_value=bank) as merge,
            patch.object(graph, "supabase") as database,
        ):
            result = graph.build_knowledge_graph().invoke({"skill": "Python"})
            self.assertEqual(result["merged_bank"], bank)
            self.assertEqual(result["sources"], [])
            extract.assert_not_called()
            merge.assert_called_once_with(bank, {"technology": "Python", "questions": []})
            database.table.assert_called_once_with("skill_knowledge")

    def test_missing_search_key_skips_network(self):
        with (
            patch.dict(interview_sources.os.environ, {"TAVILY_API_KEY": ""}),
            patch.object(interview_sources, "TavilyClient") as client,
        ):
            self.assertEqual(interview_sources.discover_interview_sources("Python"), [])
            client.assert_not_called()

    def test_successful_search_keeps_web_sources(self):
        sources = [{"title": "Python interviews", "url": "https://roadmap.sh/python"}]
        with patch.object(graph, "discover_interview_sources", return_value=sources):
            self.assertEqual(graph.discover_sources_node({"skill": "Python"}), {"sources": sources})


if __name__ == "__main__":
    unittest.main()
