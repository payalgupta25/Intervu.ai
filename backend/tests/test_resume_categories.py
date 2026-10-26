import unittest
from unittest.mock import patch

from services.resume_llm import generate_resume_json
from services.resume_section_questions import get_smart_categories


class ResumeCategoryTests(unittest.TestCase):
    def test_parsing_and_categories_consolidate_all_aliases(self):
        parsed = {
            "sections": {
                "Skill": ["Python"],
                "Technical Skills": ["SQL", "python"],
                "Languages": "C, Java",
                "Tech Stack": {"Frontend": ["React"], "Backend": ["FastAPI"]},
                "Developer Tools": ["Git"],
                "Libraries": ["NumPy"],
                "Projects": [{"name": "Portfolio"}],
                "Community Involvement": ["Organized a meetup"],
            },
            "normalized": {"Frameworks": ["Django"]},
        }
        with patch("services.resume_llm.generate_llm_json", return_value=parsed):
            result = generate_resume_json("Example resume")
        self.assertEqual(result["skills"], ["Python", "SQL", "C", "Java", "React", "FastAPI", "Git", "NumPy", "Django"])
        categories = get_smart_categories(result)
        skills = [category for category in categories if category["category_type"] == "skills"]
        self.assertEqual(len(skills), 1)
        self.assertEqual(skills[0]["count"], 9)
        self.assertEqual(skills[0]["route"], "/practice/skills")
        self.assertEqual({category["key"] for category in categories}, {"Skills", "Projects", "Community Involvement"})


if __name__ == "__main__":
    unittest.main()
