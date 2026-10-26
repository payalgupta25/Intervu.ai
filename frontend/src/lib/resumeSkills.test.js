import { readFileSync } from "node:fs";
import assert from "node:assert/strict";
import { test } from "node:test";
import { collectResumeSkills } from "./resumeSkills.js";

const cases = JSON.parse(readFileSync(new URL("../../../tests/resume_skills_cases.json", import.meta.url), "utf8"));
for (const { name, resume, expected } of cases) {
  test(name, () => {
    const original = JSON.stringify(resume);
    assert.deepEqual(collectResumeSkills(resume), expected);
    assert.equal(JSON.stringify(resume), original);
  });
}
