import json
from pathlib import Path
import unittest

from services.resume_skills import extract_resume_skills


class ResumeSkillsTests(unittest.TestCase):
    def test_saved_resume_shapes(self):
        cases = json.loads((Path(__file__).resolve().parents[2] / "tests" / "resume_skills_cases.json").read_text())
        for case in cases:
            with self.subTest(case=case["name"]):
                original = json.dumps(case["resume"])
                self.assertEqual(extract_resume_skills(case["resume"]), case["expected"])
                self.assertEqual(json.dumps(case["resume"]), original)

    def test_non_technical_items_are_filtered(self):
        self.assertEqual(extract_resume_skills({"skills": ["Communication", "Leadership", "Python", "C", "R"]}), ["Python", "C", "R"])


if __name__ == "__main__":
    unittest.main()
