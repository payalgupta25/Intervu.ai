// Read preserved resume headings as well as the parser's canonical fields.
export function isSkillsHeading(name) {
  const clean = String(name).replace(/([a-z])([A-Z])/g, "$1 $2").toLowerCase().replace(/[\W_]+/g, " ").trim();
  return /\b(skill\w*|technolog\w*|competenc\w*|proficien\w*|languages?|frameworks?|libraries|databases?|tools?|toolkit|tooling|tech\s*stack|expertise|technical\s+(knowledge|stack|background|strengths?|abilities|acumen)|programming|development\s+stack)\b/.test(clean) && !/soft|interpersonal|behavio/.test(clean);
}

export function collectResumeSkills(resume) {
  const items = [];
  function collect(value) {
    if (typeof value === "string") {
      for (const line of value.split(/[\n;,|•]+/)) {
        const item = line.replace(/^[\s*–—-]+/, "").trim();
        // "Languages: Python, Java" is a group label, not a skill.
        const content = item.includes(":") ? item.slice(item.indexOf(":") + 1).trim() : item;
        if (content) items.push(content);
      }
    } else if (Array.isArray(value)) {
      value.forEach(collect);
    } else if (value && typeof value === "object") {
      if (typeof value.name === "string") collect(value.name);
      for (const [key, nested] of Object.entries(value)) {
        if (!["name", "level", "proficiency", "years", "description"].includes(key.toLowerCase()) && !/soft|interpersonal|behavio/i.test(key)) {
          collect(nested);
        }
      }
    }
  }

  for (const container of [resume, resume?.sections, resume?.normalized]) {
    if (!container || typeof container !== "object" || Array.isArray(container)) continue;
    for (const [heading, value] of Object.entries(container)) {
      if (isSkillsHeading(heading)) collect(value);
    }
  }
  const seen = new Set();
  return items.filter((item) => {
    const key = item.toLowerCase();
    if (seen.has(key)) return false;
    seen.add(key);
    return true;
  });
}
