import re


def is_skills_heading(name: str) -> bool:
    clean = re.sub(r"([a-z])([A-Z])", r"\1 \2", str(name))
    clean = re.sub(r"[\W_]+", " ", clean.lower()).strip()
    return bool(re.search(r"\b(skill\w*|technolog\w*|competenc\w*|proficien\w*|languages?|frameworks?|libraries|databases?|tools?|toolkit|tooling|tech\s*stack|expertise|technical\s+(knowledge|stack|background|strengths?|abilities|acumen)|programming|development\s+stack)\b", clean)) and not re.search(
        r"soft|interpersonal|behavio", clean
    )


def extract_resume_skills(resume: dict) -> list[str]:
    """Read canonical arrays and preserved headings without changing source sections."""
    items = []

    def collect(value):
        if isinstance(value, str):
            for line in re.split(r"[\n;,|•]+", value):
                item = re.sub(r"^[\s*–—-]+", "", line).strip()
                if ":" in item:
                    item = item.split(":", 1)[1].strip()
                if item and is_technical_skill(item):
                    items.append(item)
        elif isinstance(value, list):
            for nested in value:
                collect(nested)
        elif isinstance(value, dict):
            if isinstance(value.get("name"), str):
                collect(value["name"])
            for key, nested in value.items():
                if str(key).lower() not in {"name", "level", "proficiency", "years", "description"} and not re.search(r"soft|interpersonal|behavio", str(key), re.I):
                    collect(nested)

    if not isinstance(resume, dict):
        return []
    for container in (resume, resume.get("sections"), resume.get("normalized")):
        if isinstance(container, dict):
            for heading, value in container.items():
                if is_skills_heading(heading):
                    collect(value)

    unique = {}
    for item in items:
        unique.setdefault(item.casefold(), item)
    return list(unique.values())

NON_TECHNICAL_PATTERNS = [
    r"\b(communication|verbal|written|listening)\b",
    r"\b(collaboration|teamwork|team player|team work)\b",
    r"\b(quick learner|fast learner|eager to learn|adaptab\w*|learning agility)\b",
    r"\b(public speaking|presentation|storytelling)\b",
    r"\b(problem solving|problem solver|critical thinking|analytical thinking|creative thinking)\b",
    r"\b(time management|organization skills?|multitask\w*|punctual\w*|work ethic)\b",
    r"\b(leadership|people management|decision making|negotiat\w*|conflict resolution)\b",
    r"\b(detail[- ]oriented|self[- ]motivated|hardworking|hard[- ]working)\b",
    r"\b(interpersonal|emotional intelligence|empathy|creativity)\b",
    r"\d+\+?\s*(problems?|questions?|leetcode|gfg|geeksforgeeks|contest|stars?|rating)",
    r"\b(leetcode|geeksforgeeks|gfg|codeforces|codechef|hackerrank)\b",
    r"^(solved|participated|achieved|scored|ranked|secured|experienced in|proficient in|knowledge of|familiar with|certified in)\b",
    r"\b(cricket|football|chess|gaming|music|photography|traveling|travelling|reading|dancing)\b",
]

KNOWN_TECHNICAL_SET = {
    "c", "c++", "c#", "python", "javascript", "typescript", "java", "go", "golang",
    "rust", "ruby", "php", "swift", "kotlin", "dart", "r", "scala", "perl", "lua",
    "html", "html5", "css", "css3", "sql", "bash", "shell", "powershell", "solidity",
    "dbms", "rdbms", "os", "operating systems", "operating system",
    "computer networks", "networking", "computer architecture", "coa",
    "software engineering", "data structures", "algorithms", "dsa",
    "oop", "oops", "object oriented programming", "system design",
    "react", "react.js", "reactjs", "react native", "next.js", "nextjs",
    "vue", "vue.js", "angular", "svelte", "node.js", "nodejs", "express",
    "express.js", "nestjs", "django", "flask", "fastapi", "spring",
    "spring boot", "asp.net", ".net", "laravel", "ruby on rails", "rails",
    "flutter", "tailwind", "tailwind css", "bootstrap", "redux", "graphql",
    "rest api", "rest apis", "mysql", "postgresql", "postgres", "mongodb",
    "redis", "sqlite", "oracle", "cassandra", "dynamodb", "mariadb", "firebase",
    "supabase", "git", "github", "gitlab", "docker", "kubernetes", "k8s",
    "aws", "azure", "gcp", "linux", "unix", "postman", "kafka", "rabbitmq",
    "nginx", "ci/cd", "devops", "cloud computing", "machine learning",
    "deep learning", "artificial intelligence", "ai", "ml", "nlp",
    "computer vision", "data science", "data analytics", "pandas", "numpy",
    "tensorflow", "pytorch",
}


def is_technical_skill(skill: str) -> bool:
    if not isinstance(skill, str):
        return False
    trimmed = skill.strip()
    lower = trimmed.lower()
    if lower in KNOWN_TECHNICAL_SET:
        return True
    if len(trimmed) < 2 or len(trimmed) > 35:
        return False
    if len(trimmed.split()) > 4:
        return False
    for pattern in NON_TECHNICAL_PATTERNS:
        if re.search(pattern, trimmed, re.IGNORECASE):
            return False
    return True


