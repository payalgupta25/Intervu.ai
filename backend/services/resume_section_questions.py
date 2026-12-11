"""Question generation and smart categorization for any resume section.

This service:
1. Smartly categorizes resume sections:
   - Excludes non-interviewable sections (Summary, Objective, Contact Info, Bio, etc.)
   - Consolidates Skills into a unified category
   - Dynamically identifies Experience, Projects, Education, Certifications, Achievements,
     and any custom user sections.
2. Extracts and resolves section content from parsed JSON (both 'sections' and 'normalized')
   and raw resume text with semantic aliases.
3. Generates 15-20 in-depth interview questions:
   - 10-15 questions strictly grounded in the user's specific resume content
   - 5-6 generalized questions (architecture trade-offs, behavioral/STAR, debugging, best practices)
   - Interleaves them evenly so generalized questions are never contiguous.
4. Caches generated question banks in Supabase for instant re-loads.
"""

import json
import hashlib
import logging
import re
from datetime import datetime, timezone
from typing import Any, Optional

from config import supabase
from services.llm_service import generate_llm_json

logger = logging.getLogger(__name__)

# Patterns for sections that should NEVER be shown in interview categories
EXCLUDED_PATTERNS = [
    r"^summary$",
    r"^professional\s+summary$",
    r"^executive\s+summary$",
    r"^career\s+summary$",
    r"^summary\s+of\s+qualifications$",
    r"^profile\s+summary$",
    r"^profile$",
    r"^about(\s+me)?$",
    r"^bio(graphy)?$",
    r"^objective$",
    r"^career\s+objective$",
    r"^personal\s+statement$",
    r"^professional\s+statement$",
    r"^career\s+profile$",
    r"^contact(\s+(information|details))?$",
    r"^personal(\s+(details|info|information|profile))?$",
    r"^declaration$",
    r"^reference[s]?$",
    r"^referee[s]?$",
    r"^hobbi(es)?$",
    r"^interests?$",
    r"^social[s]?$",
    r"^links?$",
    r"^address$",
    r"^education(al)?$",
    r"^academic\s+(background|history|qualifications?)$",
    r"^degrees?$",
    r"^qualifications?$",
]


def is_excluded_section(name: str) -> bool:
    """Checks if a section name matches the blacklist of non-interviewable sections."""
    clean = re.sub(r"[\W_]+", " ", str(name).strip().lower()).strip()
    if any(re.search(pat, clean) for pat in EXCLUDED_PATTERNS):
        return True
    return bool(re.search(r"\b(summary|objective|education|degree|qualification|contact|personal details|hobbies|interests|references|declaration)\b", clean))


def is_skills_heading(name: str) -> bool:
    """Checks if a heading represents technical skills or technologies."""
    clean = re.sub(r"[^a-z0-9]+", " ", str(name).strip().lower())
    return bool(re.search(r"\b(skill|skills|technology|technologies|tech|competenc\w*|tools?|toolkit|stack|stacks|programming languages|languages)\b", clean))


def canonicalize_section_key(name: str) -> str:
    """Normalizes section name into a clean alphanumeric key for caching."""
    return re.sub(r"[^a-z0-9]", "", str(name).strip().lower())


def _resume_fingerprint(parsed_json: dict, resume_text: str) -> str:
    """Changes whenever the parsed resume changes, while ignoring cached banks."""
    fingerprint_data = dict(parsed_json) if isinstance(parsed_json, dict) else {}
    fingerprint_data.pop("section_questions", None)
    serialized = json.dumps(
        {"parsed_json": fingerprint_data, "resume_text": resume_text or ""},
        sort_keys=True,
        ensure_ascii=False,
        default=str,
    )
    return hashlib.sha256(serialized.encode("utf-8")).hexdigest()


def _has_content(value: Any) -> bool:
    if value is None:
        return False
    if isinstance(value, str):
        return bool(value.strip())
    if isinstance(value, (list, tuple)):
        return any(_has_content(item) for item in value)
    if isinstance(value, dict):
        return any(_has_content(item) for item in value.values())
    return bool(value)


def _section_type(name: str) -> tuple[str, str, str]:
    clean = re.sub(r"[_-]+", " ", str(name)).strip().lower()
    if any(w in clean for w in ["experience", "employment", "internship", "responsibilit", "position of", "work history", "career history"]):
        return "experience", "Briefcase", "experience.md"
    if any(w in clean for w in ["project", "portfolio"]):
        return "projects", "FolderGit2", "projects.py"
    if any(w in clean for w in ["education", "academic", "qualification", "degree"]):
        return "education", "GraduationCap", "education.sql"
    if any(w in clean for w in ["certif", "license", "course", "training", "credential", "achieve", "award", "honor", "accomplish", "hackathon", "publication", "patent"]):
        return "highlights", "Award", "highlights"
    return "other", "Terminal", "section.txt"


def get_smart_categories(parsed_json: dict) -> list[dict]:
    """Dynamically categorizes resume sections for interview practice.

    Groups resume headings by interview topic, consolidates aliases, and skips
    administrative or low-value sections such as education and summaries.
    """
    if not parsed_json or not isinstance(parsed_json, dict):
        return []

    categories = []
    sections = parsed_json.get("sections") or {}
    normalized = parsed_json.get("normalized") or {}
    if not isinstance(sections, dict):
        sections = {}
    if not isinstance(normalized, dict):
        normalized = {}

    # 1. Consolidated Skills
    skills_list = parsed_json.get("skills") or []
    if isinstance(sections, dict):
        for k, v in sections.items():
            if is_skills_heading(k) and _has_content(v):
                if not skills_list:
                    skills_list = v if isinstance(v, list) else [v]
                elif isinstance(v, list):
                    skills_list = list(skills_list) + v

    if _has_content(skills_list):
        count = len(skills_list) if isinstance(skills_list, (list, dict)) else 1
        categories.append({
            "key": "Skills",
            "title": "Technical Skills",
            "category_type": "skills",
            "count": count,
            "icon": "Code2",
            "ext": "skills.json",
            "route": "/practice/skills",
        })
    seen_types = set()
    grouped_sections: dict[str, list[tuple[str, Any]]] = {}
    normalized_aliases = {
        "experience": ("experience", "work experience"),
        "projects": ("projects", "projects"),
    }

    # 2. Iterate through sections in parsed_json
    if isinstance(sections, dict):
        for raw_key, value in sections.items():
            if not _has_content(value) or is_excluded_section(raw_key):
                continue
            if is_skills_heading(raw_key):
                if _has_content(value):
                    if not skills_list:
                        skills_list = value if isinstance(value, list) else [value]
                    elif isinstance(value, list):
                        skills_list = list(skills_list) + value
                continue

            cat_type, icon, ext = _section_type(raw_key)
            if cat_type == "education":
                continue
            if cat_type in {"experience", "projects", "highlights"}:
                grouped_sections.setdefault(cat_type, []).append((str(raw_key), value))
                seen_types.add(cat_type)
                continue
            # Keep genuinely useful custom sections, while filtering personal
            # and administrative headings above.
            if cat_type == "other":
                normalized_name = re.sub(r"[^a-z0-9]+", " ", str(raw_key).lower()).strip()
                if len(normalized_name.split()) > 6:
                    continue
                grouped_sections.setdefault(f"custom:{canonicalize_section_key(raw_key)}", []).append((str(raw_key), value))
                continue
            seen_types.add(cat_type)

            # Determine accurate item count
            count = 1
            if isinstance(value, list):
                count = len(value)
            elif isinstance(value, str):
                bullets = re.findall(r"(?:^|\n)\s*[•\-–*—]\s+", value)
                if bullets:
                    count = len(bullets)
                else:
                    lines = [l for l in value.split("\n") if l.strip()]
                    count = max(1, len(lines))
            elif isinstance(value, dict):
                count = len(value)

            # Format title nicely (e.g. "Positions of Responsibility", "Work Experience")
            title = str(raw_key).replace("_", " ").strip()
            title = re.sub(r"^[0-9]+\.\s*", "", title)
            title = " ".join(w.capitalize() for w in title.split())

            categories.append({
                "key": raw_key,
                "title": title,
                "category_type": cat_type,
                "count": count,
                "icon": icon,
                "ext": ext,
                "route": f"/practice/section/{raw_key}",
            })

    # Emit one card per canonical topic even when resumes use multiple headings.
    for cat_type, entries in grouped_sections.items():
        category_type = cat_type.split(":", 1)[0]
        if category_type == "experience":
            title, icon = "Experience", "Briefcase"
            key = title
        elif category_type == "projects":
            title, icon = "Projects", "FolderGit2"
            key = title
        elif category_type == "highlights":
            title, icon = "Achievements & Certifications", "Award"
            key = title
        else:
            title, icon = entries[0][0].strip(), "Terminal"
            key = entries[0][0]
        categories.append({"key": key, "title": title, "category_type": category_type, "count": sum(len(v) if isinstance(v, (list, dict)) else 1 for _, v in entries), "icon": icon, "ext": "section.txt", "route": f"/practice/section/{key}"})

    # 3. Fallback: Include normalized categories if absent from sections
    for norm_key, (cat_type, title) in normalized_aliases.items():
        items = normalized.get(norm_key)
        if cat_type in seen_types or not _has_content(items):
            continue
        icon, ext = {"experience": ("Briefcase", "experience.md"), "projects": ("FolderGit2", "projects.py"), "highlights": ("Award", "highlights")}[cat_type]
        categories.append({"key": title, "title": title, "category_type": cat_type, "count": len(items) if isinstance(items, list) else 1, "icon": icon, "ext": ext, "route": f"/practice/section/{title}"})

    if "highlights" not in seen_types:
        highlight_items = [normalized.get(name) for name in ("achievements", "certifications") if _has_content(normalized.get(name))]
        if highlight_items:
            count = sum(len(items) if isinstance(items, (list, dict)) else 1 for items in highlight_items)
            categories.append({"key": "Achievements & Certifications", "title": "Achievements & Certifications", "category_type": "highlights", "count": count, "icon": "Award", "ext": "highlights", "route": "/practice/section/Achievements%20%26%20Certifications"})

    return categories


def resolve_section_content(parsed_json: dict, resume_text: str, section_name: str) -> tuple[str, str]:
    """Locates and formats section content across parsed sections, normalized data, and raw resume text."""
    if not parsed_json:
        parsed_json = {}

    sections = parsed_json.get("sections") or {}
    normalized = parsed_json.get("normalized") or {}
    if not isinstance(sections, dict):
        sections = {}
    if not isinstance(normalized, dict):
        normalized = {}
    wanted = str(section_name).strip()
    wanted_lower = wanted.lower()

    # Canonical cards can represent several separate resume headings. Include
    # all matching sections in one question context instead of dropping aliases.
    target_type = _section_type(wanted)[0]
    if target_type in {"experience", "projects", "highlights"}:
        matches = [(k, v) for k, v in sections.items() if _section_type(k)[0] == target_type and _has_content(v)]
        parts = [f"{heading}:\n{_format_content_payload(heading, value, normalized)}" for heading, value in matches]
        norm_keys = {
            "experience": ("experience",),
            "projects": ("projects",),
            "highlights": ("achievements", "certifications"),
        }[target_type]
        if not matches:
            for norm_key in norm_keys:
                if _has_content(normalized.get(norm_key)):
                    parts.append(f"{norm_key.title()}:\n{_format_content_payload(norm_key.title(), None, normalized, force_norm_key=norm_key)}")
        if parts:
            return wanted, "\n\n".join(parts)

    # 1. Direct casefold match in sections
    for k, v in sections.items():
        if k.strip().lower() == wanted_lower:
            return k, _format_content_payload(k, v, normalized)

    # 2. Semantic synonym mapping
    is_exp = any(w in wanted_lower for w in ["experience", "work", "employment", "internship", "responsib", "position", "career"])
    is_proj = any(w in wanted_lower for w in ["project", "portfolio"])
    is_edu = any(w in wanted_lower for w in ["education", "academic", "qualification", "degree"])
    is_cert = any(w in wanted_lower for w in ["certif", "license", "course", "training", "credential"])
    is_ach = any(w in wanted_lower for w in ["achieve", "award", "honor", "accomplish", "hackathon", "publication"])

    for k, v in sections.items():
        k_lower = k.lower()
        if is_exp and any(w in k_lower for w in ["experience", "work", "employment", "internship", "responsib", "position"]):
            return k, _format_content_payload(k, v, normalized)
        if is_proj and any(w in k_lower for w in ["project", "portfolio"]):
            return k, _format_content_payload(k, v, normalized)
        if is_edu and any(w in k_lower for w in ["education", "academic", "qualification"]):
            return k, _format_content_payload(k, v, normalized)
        if is_cert and any(w in k_lower for w in ["certif", "license", "course", "training"]):
            return k, _format_content_payload(k, v, normalized)
        if is_ach and any(w in k_lower for w in ["achieve", "award", "honor", "accomplish", "hackathon"]):
            return k, _format_content_payload(k, v, normalized)

    # 3. Look in normalized if sections didn't have it
    target_norm_key = None
    if is_exp: target_norm_key = "experience"
    elif is_proj: target_norm_key = "projects"
    elif is_edu: target_norm_key = "education"
    elif is_cert: target_norm_key = "certifications"
    elif is_ach: target_norm_key = "achievements"

    if target_norm_key and normalized.get(target_norm_key):
        return wanted.capitalize(), _format_content_payload(wanted.capitalize(), None, normalized, force_norm_key=target_norm_key)

    # 4. Search raw resume_text for heading
    if resume_text:
        pattern = rf"(?i)(?:^|\n)\s*(?:#+\s*)?(?:[0-9]+\.\s*)?({re.escape(wanted)}[\w\s]*)(?:\n|:)([\s\S]*?)(?=(?:\n\s*(?:#+\s*)?[A-Z][A-Za-z\s]{{2,25}}(?:\n|:|$))|\Z)"
        match = re.search(pattern, resume_text)
        if match:
            heading = match.group(1).strip()
            body = match.group(2).strip()
            if body:
                return heading, body

    # 5. Fuzzy match on any section key
    for k, v in sections.items():
        if wanted_lower in k.lower() or k.lower() in wanted_lower:
            return k, _format_content_payload(k, v, normalized)

    return wanted, ""


def _format_content_payload(section_heading: str, section_value: Any, normalized: dict, force_norm_key: str = None) -> str:
    """Formats structured entries and raw section text into clean text for prompt context."""
    parts = []
    heading_lower = section_heading.lower()
    norm_key = force_norm_key

    if not norm_key:
        if any(w in heading_lower for w in ["experience", "work", "responsib", "employment", "internship"]):
            norm_key = "experience"
        elif any(w in heading_lower for w in ["project", "portfolio"]):
            norm_key = "projects"
        elif any(w in heading_lower for w in ["education", "academic", "qualification"]):
            norm_key = "education"
        elif any(w in heading_lower for w in ["certif", "license", "course"]):
            norm_key = "certifications"
        elif any(w in heading_lower for w in ["achieve", "award", "honor", "hackathon"]):
            norm_key = "achievements"

    if not section_value and norm_key and normalized.get(norm_key):
        norm_items = normalized[norm_key]
        if isinstance(norm_items, list) and norm_items:
            parts.append(f"STRUCTURED {norm_key.upper()} ENTRIES:")
            for item in norm_items:
                if isinstance(item, dict):
                    line_items = [f"{k}: {v}" for k, v in item.items() if v]
                    parts.append("  • " + " | ".join(line_items))
                else:
                    parts.append(f"  • {item}")

    if section_value:
        if isinstance(section_value, str) and section_value.strip():
            parts.append(f"\nSECTION TEXT:\n{section_value.strip()}")
        elif isinstance(section_value, list):
            parts.append(f"\nSECTION DETAILS:\n" + "\n".join(f"  • {item}" for item in section_value))
        elif isinstance(section_value, dict):
            parts.append(f"\nSECTION DETAILS:\n{json.dumps(section_value, indent=2)}")

    return "\n".join(parts)


def interleave_questions(specific: list[dict], generalized: list[dict]) -> list[dict]:
    """Interleaves specific and generalized questions so that generalized questions

    are distributed evenly and are never contiguous ("not contagiously").
    """
    for q in specific:
        q["type"] = "specific"
        q["type_label"] = "Resume-Grounded"
    for q in generalized:
        q["type"] = "generalized"
        q["type_label"] = "Core Concept"

    if not generalized:
        for idx, q in enumerate(specific):
            q["id"] = idx + 1
        return specific

    if not specific:
        for idx, q in enumerate(generalized):
            q["id"] = idx + 1
        return generalized

    s_count = len(specific)
    g_count = len(generalized)
    step = max(2, s_count // (g_count + 1))

    result = []
    s_idx = 0
    g_idx = 0

    while s_idx < s_count or g_idx < g_count:
        for _ in range(step):
            if s_idx < s_count:
                result.append(specific[s_idx])
                s_idx += 1
        if g_idx < g_count:
            result.append(generalized[g_idx])
            g_idx += 1

    while s_idx < s_count:
        result.append(specific[s_idx])
        s_idx += 1

    for idx, q in enumerate(result):
        q["id"] = idx + 1

    return result


def normalize_text(text: str) -> str:
    """Replaces Unicode punctuation characters that may break standard ASCII encoding."""
    if not isinstance(text, str):
        return ""
    replacements = {
        "\u2011": "-",
        "\u2013": "-",
        "\u2014": "--",
        "\u2018": "'",
        "\u2019": "'",
        "\u201c": '"',
        "\u201d": '"',
        "\u2026": "...",
    }
    for k, v in replacements.items():
        text = text.replace(k, v)
    return text.strip()


DOMAIN_GENERALIZED = {
    "experience": [
        {
            "question": "Can you describe a scenario where a critical bug or performance regression slipped into production? How did you diagnose, resolve, and prevent future recurrence?",
            "answer": "A strong response follows the STAR method: describes a real incident, identifies root cause analysis (logs, APM, telemetry), details immediate mitigation (rollback or hotfix), and highlights preventative measures (regression test suites, circuit breakers, improved CI checks).",
            "difficulty": "Intermediate",
            "key_points": ["Incident triage and telemetry analysis", "Rollback vs. hotfix strategy", "Blameless post-mortem and preventative tests"]
        },
        {
            "question": "How do you navigate technical disagreements with peers or senior engineers regarding software architecture or design trade-offs?",
            "answer": "A strong candidate emphasizes collaborative alignment: backing arguments with data, benchmark tests, or minimal POCs; evaluating trade-offs objectively against business constraints; and committing fully once a consensus or decision is reached.",
            "difficulty": "Intermediate",
            "key_points": ["Data-driven decision making and benchmarking", "Active listening and understanding opposing trade-offs", "Disagree and commit culture"]
        },
        {
            "question": "When faced with tight deadlines and ambiguous requirements, how do you prioritize essential features versus paying down technical debt?",
            "answer": "The candidate should articulate a risk-weighted approach: defining a minimum viable product (MVP), identifying high-risk architecture bottlenecks early, documenting intentional technical debt with a scheduled remediation plan, and keeping stakeholders continuously informed.",
            "difficulty": "Advanced",
            "key_points": ["MVP scoping and critical path prioritization", "Quantifying and tracking technical debt", "Stakeholder communication and risk management"]
        },
        {
            "question": "What is your approach to performing and receiving thorough code reviews? How do you balance code quality with delivery velocity?",
            "answer": "An effective response outlines clear review criteria: focusing on correctness, maintainability, scalability, and security; automating linting/formatting via CI so humans focus on logic; giving constructive actionable feedback; and maintaining timely review turnaround.",
            "difficulty": "Fundamental",
            "key_points": ["Automating style/linting to keep reviews focused on logic", "Checking for edge cases, error handling, and security", "Constructive, respectful communication"]
        },
        {
            "question": "Tell me about a time when you had to rapidly ramp up on an unfamiliar framework, language, or domain to deliver a critical milestone.",
            "answer": "The candidate should detail a systematic learning process: reading official documentation and architectural patterns, building small sandboxes/spikes, consulting team experts, and delivering iterative increments with test coverage.",
            "difficulty": "Intermediate",
            "key_points": ["Structured self-directed learning approach", "Prototyping and spike testing", "Delivering incrementally while managing project deadlines"]
        }
    ],
    "projects": [
        {
            "question": "How do you approach end-to-end automated testing to ensure your application remains stable as new features are rapidly introduced?",
            "answer": "A strong answer describes the testing pyramid: unit tests for isolated business logic, integration tests for API and database contracts, and lightweight E2E tests for core user journeys, backed by continuous integration checks before merging.",
            "difficulty": "Intermediate",
            "key_points": ["Testing pyramid distribution (unit, integration, E2E)", "Mocking third-party services and state management", "Automated CI/CD test gates"]
        },
        {
            "question": "What criteria and trade-offs do you evaluate when deciding between building a custom solution versus integrating a third-party managed service or library?",
            "answer": "The response should weigh total cost of ownership, time-to-market, maintenance burden, vendor lock-in, data privacy compliance, and latency versus the team's core domain focus.",
            "difficulty": "Intermediate",
            "key_points": ["Build vs. buy evaluation criteria", "Time-to-market and operational overhead", "Security, compliance, and vendor lock-in risks"]
        },
        {
            "question": "How do you diagnose and resolve client-side performance bottlenecks or memory leaks in modern web applications?",
            "answer": "The candidate should explain using browser profiling tools (Chrome DevTools Performance and Memory tabs), analyzing heap snapshots for detached DOM nodes or uncleaned event listeners, optimizing component re-renders, and implementing code splitting.",
            "difficulty": "Advanced",
            "key_points": ["Memory profiling and heap snapshot analysis", "Minimizing unnecessary component re-renders and virtual DOM churn", "Asset optimization and code splitting"]
        },
        {
            "question": "How do you design REST or GraphQL APIs to ensure high backwards compatibility and clean versioning as product requirements evolve?",
            "answer": "The response should cover additive schema changes, semantic or URL-based versioning, deprecation notices with grace periods, idempotent mutations, and consistent error contract schemas.",
            "difficulty": "Intermediate",
            "key_points": ["Additive changes over breaking mutations", "Graceful deprecation headers and versioning strategies", "Consistent error structures and idempotency keys"]
        },
        {
            "question": "What essential security practices do you implement when handling user authentication, authorization, and sensitive client state?",
            "answer": "A robust answer details secure cookie storage (HttpOnly, Secure, SameSite), token expiration and refresh rotation, input sanitization to prevent XSS/CSRF, and role-based access control (RBAC) enforced on backend endpoints.",
            "difficulty": "Intermediate",
            "key_points": ["HttpOnly, Secure cookie handling vs. localStorage vulnerabilities", "CSRF and XSS defense mechanisms", "Enforcing authorization checks server-side"]
        }
    ],
    "education": [
        {
            "question": "How do you analyze time and space complexity trade-offs when designing algorithmic solutions for data-intensive systems?",
            "answer": "The response should demonstrate mastery of Big-O asymptotic notation, evaluating worst-case versus amortized performance, caching vs memory constraints, and understanding hardware cache locality.",
            "difficulty": "Fundamental",
            "key_points": ["Asymptotic Big-O analysis (time vs. memory footprint)", "Amortized complexity and data structure selection", "Cache efficiency and memory locality"]
        },
        {
            "question": "Explain the core differences between ACID guarantees in relational databases versus BASE principles in distributed systems.",
            "answer": "A strong answer breaks down Atomicity, Consistency, Isolation, and Durability in traditional RDBMS, comparing them to Basically Available, Soft state, and Eventual consistency in distributed datastores, citing CAP theorem trade-offs.",
            "difficulty": "Intermediate",
            "key_points": ["ACID transaction semantics and write locks", "Eventual consistency and CAP theorem trade-offs", "Use case selection based on consistency requirements"]
        },
        {
            "question": "How does an operating system manage concurrency, thread synchronization, and deadlock prevention in multi-threaded environments?",
            "answer": "The candidate should discuss mutexes, semaphores, atomic operations, race conditions, and the four Coffman conditions required for deadlocks along with strategies to prevent them.",
            "difficulty": "Advanced",
            "key_points": ["Mutexes, semaphores, and race condition prevention", "Four Coffman conditions for deadlocks", "Lock ordering and starvation prevention"]
        },
        {
            "question": "Explain the SOLID principles of Object-Oriented Software Design and how each principle contributes to building extensible codebases.",
            "answer": "The candidate should define Single Responsibility, Open/Closed, Liskov Substitution, Interface Segregation, and Dependency Inversion with concrete practical examples illustrating decoupled, testable code.",
            "difficulty": "Fundamental",
            "key_points": ["Definitions and practical examples of each SOLID principle", "Decoupling dependencies via interfaces/abstractions", "Promoting testability and modularity"]
        },
        {
            "question": "What systematic methodology do you employ when debugging complex, intermittent issues that cannot be easily reproduced locally?",
            "answer": "A great answer covers distributed tracing, structured logging with correlation IDs, reproducing states via telemetry or staging environments, hypothesis testing, and binary search debugging (git bisect).",
            "difficulty": "Intermediate",
            "key_points": ["Correlation IDs and structured log aggregation", "Binary search debugging and git bisect", "Hypothesis-driven root cause isolation"]
        }
    ]
}


def generate_section_questions(
    section_name: str,
    section_content: str,
    candidate_context: Optional[dict] = None,
    requested_count: int = 20
) -> dict:
    """Generates resume-grounded and domain-relevant questions, then interleaves them."""
    def _safe_strings(items: Any) -> list[str]:
        if not items or not isinstance(items, list):
            return []
        res = []
        for x in items:
            if isinstance(x, str):
                s = x.strip()
                if s: res.append(s)
            elif isinstance(x, dict):
                val = x.get("name") or x.get("skill") or x.get("title") or next(iter(x.values()), None)
                if val: res.append(str(val).strip())
        return res

    context = candidate_context or {}
    skills = _safe_strings(context.get("skills"))
    technologies = _safe_strings(context.get("technologies"))
    project_names = _safe_strings(context.get("project_names"))

    tech_summary = []
    if skills:
        tech_summary.append(f"Skills: {', '.join(skills[:15])}")
    if technologies:
        tech_summary.append(f"Technologies: {', '.join(technologies[:15])}")
    if project_names:
        tech_summary.append(f"Project names: {', '.join(project_names[:5])}")

    broader_context = "\n".join(tech_summary) if tech_summary else "N/A"

    prompt = f"""
You are an expert interviewer for the profession and domain evidenced by the candidate's resume. Conduct an in-depth interview on the resume section: '{section_name}'.

SECTION CONTENT:
{section_content}

CANDIDATE BROADER SKILLS & TECHNOLOGIES:
{broader_context}

TASK:
Generate exactly {requested_count} challenging, realistic interview questions for this resume section:
1. {max(10, requested_count - 6)} in-depth SPECIFIC questions:
   - Deeply grounded in the candidate's actual projects, roles, responsibilities, tools, frameworks, and metrics from this section.
   - Probe decisions, methods, responsibilities, problem-solving, trade-offs, collaboration, and measurable results that are actually supported by this section.
   - Ask about technical implementation only when the resume supports it; adapt questions to this candidate's profession and domain.
   - Mention the candidate's specific employers, projects, tools, achievements, or credentials wherever relevant.
   - Do NOT ask generic questions for this set.
2. {min(6, max(5, requested_count - max(10, requested_count - 6)))} GENERALIZED questions:
   - Five or six broadly applicable but domain-relevant questions about professional judgment, best practices, trade-offs, collaboration, quality, or behavioral STAR situations.

For EVERY single question, provide:
- "question": Clear, realistic, challenging interview question.
- "answer": Comprehensive model answer explaining what a top-tier candidate must address, including technical depth and rationale.
- "difficulty": Exactly one of "Fundamental", "Intermediate", "Advanced".
- "key_points": A list of 3-4 bullet criteria that a strong answer must include.

Return ONLY a JSON object matching this schema:
{{
  "specific_questions": [
    {{
      "question": "...",
      "answer": "...",
      "difficulty": "Intermediate",
      "key_points": ["point 1", "point 2", "point 3"]
    }}
  ],
  "generalized_questions": [
    {{
      "question": "...",
      "answer": "...",
      "difficulty": "Intermediate",
      "key_points": ["point 1", "point 2", "point 3"]
    }}
  ]
}}
"""
    system_prompt = "You are a skilled interviewer who adapts questions and model answers to the candidate's actual profession, seniority, and resume evidence."

    try:
        raw_result = generate_llm_json(prompt, system_prompt)
    except Exception as exc:
        logger.error(f"LLM question generation failed for {section_name}: {exc}")
        raise RuntimeError(f"LLM generation failed: {exc}")

    raw_specific = (
        raw_result.get("specific_questions")
        or raw_result.get("specific")
        or raw_result.get("technical_questions")
        or []
    )
    raw_generalized = (
        raw_result.get("generalized_questions")
        or raw_result.get("general_questions")
        or raw_result.get("general")
        or raw_result.get("generalized")
        or raw_result.get("behavioral_questions")
        or []
    )

    # Clean, validate, and deduplicate questions
    def sanitize(items: list[dict], source_name: str) -> list[dict]:
        clean_list = []
        seen = set()
        for item in items:
            if not isinstance(item, dict):
                continue
            q_text = normalize_text(str(item.get("question", "")))
            a_text = normalize_text(str(item.get("answer", "")))
            if not q_text or not a_text or q_text.lower() in seen:
                continue
            seen.add(q_text.lower())
            diff = item.get("difficulty", "Intermediate")
            if diff not in ["Fundamental", "Intermediate", "Advanced"]:
                diff = "Intermediate"
            raw_kp = item.get("key_points")
            if isinstance(raw_kp, list) and raw_kp:
                kp = [normalize_text(str(p)) for p in raw_kp if str(p).strip()]
            else:
                kp = ["Explain core concepts and architectural reasoning", "Provide quantifiable metrics or trade-offs"]

            clean_list.append({
                "question": q_text,
                "answer": a_text,
                "difficulty": diff,
                "key_points": kp,
                "source": source_name,
            })
        return clean_list

    clean_specific = sanitize(raw_specific, section_name)
    clean_generalized = sanitize(raw_generalized, section_name)
    existing_questions = {q["question"].casefold() for q in clean_specific + clean_generalized}

    # If the provider returned a truncated bank, ask once for only the missing
    # questions and explicitly exclude questions already present in the result.
    if len(clean_specific) < 10 or len(clean_generalized) < 5 or len(clean_specific) + len(clean_generalized) < 15:
        missing_specific = max(0, 10 - len(clean_specific))
        missing_generalized = max(0, 5 - len(clean_generalized))
        prior_questions = [q["question"] for q in clean_specific + clean_generalized]
        supplement_prompt = f"""
Create only the missing interview questions for resume section '{section_name}'.
Use only evidence from this section when writing resume-specific questions.
SECTION CONTENT:
{section_content}
Candidate skills/context: {broader_context}
Return JSON with exactly {missing_specific} additional specific_questions and {missing_generalized} additional generalized_questions.
Do not repeat or paraphrase any of these existing questions: {json.dumps(prior_questions, ensure_ascii=False)}
Each question object must include question, answer, difficulty (Fundamental, Intermediate, or Advanced), and key_points (3-4 items).
Adapt to the candidate's actual profession and do not invent facts.
"""
        try:
            supplement = generate_llm_json(supplement_prompt, system_prompt)
            if isinstance(supplement, dict):
                extra_specific = supplement.get("specific_questions") or []
                extra_generalized = supplement.get("generalized_questions") or []
                for question in sanitize(extra_specific, section_name):
                    if question["question"].casefold() not in existing_questions:
                        clean_specific.append(question)
                        existing_questions.add(question["question"].casefold())
                for question in sanitize(extra_generalized, section_name):
                    if question["question"].casefold() not in existing_questions:
                        clean_generalized.append(question)
                        existing_questions.add(question["question"].casefold())
        except Exception as exc:
            logger.warning("Supplemental question generation failed for %s: %s", section_name, exc)

    # Cap to the requested bank size while retaining a meaningful generalized mix.
    clean_specific = clean_specific[:min(15, max(10, requested_count - 5))]
    clean_generalized = clean_generalized[:min(6, max(5, requested_count - len(clean_specific)))]

    interleaved = interleave_questions(clean_specific, clean_generalized)

    return {
        "section": section_name,
        "question_bank_version": 2,
        "total_questions": len(interleaved),
        "specific_count": len(clean_specific),
        "generalized_count": len(clean_generalized),
        "questions": interleaved,
    }


def get_or_generate_section_questions(
    user_id: str,
    section_name: str,
    question_count: int = 20,
    regenerate: bool = False
) -> dict:
    """Fetches cached questions from Supabase or generates new questions for the given section."""
    if is_skills_heading(section_name):
        raise ValueError("Skills practice has a dedicated pipeline at /practice/skills.")
    if is_excluded_section(section_name):
        raise ValueError(f"The '{section_name}' section is not available for interview practice.")

    # 1. Fetch resume data for user
    res = (
        supabase.table("resume_data")
        .select("parsed_json, resume_text")
        .eq("user_id", user_id)
        .maybe_single()
        .execute()
    )

    if not res.data:
        raise ValueError("No resume data found for this user. Please upload a resume first.")

    row = res.data
    parsed_json = row.get("parsed_json") or {}
    resume_text = row.get("resume_text") or ""
    if not isinstance(parsed_json, dict):
        parsed_json = {}
    resume_fingerprint = _resume_fingerprint(parsed_json, resume_text)

    categories = get_smart_categories(parsed_json)
    requested_key = canonicalize_section_key(section_name)
    category = next((item for item in categories if canonicalize_section_key(item["key"]) == requested_key), None)
    if not category:
        raise ValueError(f"Section '{section_name}' was not found among this resume's practice categories.")

    canonical_key = canonicalize_section_key(category["key"])

    # 2. Check the dedicated per-user/per-section bank table.
    dedicated_cache_available = True
    try:
        saved = (
            supabase.table("resume_section_question_banks")
            .select("question_bank")
            .eq("user_id", user_id)
            .eq("section_key", canonical_key)
            .eq("resume_fingerprint", resume_fingerprint)
            .maybe_single()
            .execute()
        )
        saved_bank = (saved.data or {}).get("question_bank")
        if isinstance(saved_bank, dict) and saved_bank.get("question_bank_version") == 2:
            saved_questions = saved_bank.get("questions") or []
            if len(saved_questions) >= 15:
                return {
                    **saved_bank,
                    "cached": True,
                    "cache_storage": "resume_section_question_banks",
                }
    except Exception as cache_err:
        # Keep deployments working until the migration is applied; the fallback
        # stores the bank in the existing per-user resume JSON row.
        dedicated_cache_available = False
        logger.warning("Cannot read resume_section_question_banks; using resume_data cache: %s", cache_err)

    # 3. Compatibility cache for deployments that have not applied the migration.
    question_cache = parsed_json.get("section_questions") or {}
    if not isinstance(question_cache, dict):
        question_cache = {}
    cached_bank = question_cache.get(canonical_key)
    if not regenerate and cached_bank and isinstance(cached_bank, dict):
        cached_questions = cached_bank.get("questions") or []
        if (
            cached_bank.get("question_bank_version") == 2
            and cached_bank.get("resume_fingerprint") == resume_fingerprint
            and len(cached_questions) >= 15
        ):
            if not dedicated_cache_available:
                logger.info("Loaded %s cached questions for '%s' from resume_data (user: %s)", len(cached_questions), section_name, user_id)
                return {**cached_bank, "cached": True, "cache_storage": "resume_data"}

            # Migrate a bank created before the dedicated table was available,
            # instead of regenerating it or leaving the new table empty.
            try:
                supabase.table("resume_section_question_banks").upsert({
                    "user_id": user_id,
                    "section_key": canonical_key,
                    "section_name": cached_bank.get("section") or section_name,
                    "resume_fingerprint": resume_fingerprint,
                    "question_bank": cached_bank,
                    "updated_at": datetime.now(timezone.utc).isoformat(),
                }, on_conflict="user_id,section_key,resume_fingerprint").execute()
                logger.info("Migrated cached section questions for '%s' into resume_section_question_banks", section_name)
                return {**cached_bank, "cached": True, "cache_storage": "resume_section_question_banks"}
            except Exception as migration_err:
                logger.warning("Could not migrate cached bank for '%s' into the dedicated table: %s", section_name, migration_err)
                return {**cached_bank, "cached": True, "cache_storage": "resume_data"}

    # 4. Resolve Section Content
    actual_name, content = resolve_section_content(parsed_json, resume_text, section_name)
    if not content or not content.strip():
        raise ValueError(f"Section '{section_name}' contains no readable content in your resume.")

    candidate_context = {
        "skills": parsed_json.get("skills", []),
        "technologies": parsed_json.get("technologies", []),
        "project_names": parsed_json.get("project_names", []),
    }

    # 5. Generate Questions
    result = generate_section_questions(
        section_name=actual_name,
        section_content=content,
        candidate_context=candidate_context,
        requested_count=question_count
    )

    result["resume_fingerprint"] = resume_fingerprint

    # 6. Persist this stable bank. The dedicated table prevents arbitrary
    # resume headings from requiring schema changes and keeps resume JSON clean.
    storage_location = "none"
    try:
        if dedicated_cache_available:
            supabase.table("resume_section_question_banks").upsert({
                "user_id": user_id,
                "section_key": canonical_key,
                "section_name": actual_name,
                "resume_fingerprint": resume_fingerprint,
                "question_bank": result,
                "updated_at": datetime.now(timezone.utc).isoformat(),
            }, on_conflict="user_id,section_key,resume_fingerprint").execute()
            storage_location = "resume_section_question_banks"
        else:
            section_questions = parsed_json.get("section_questions") or {}
            if not isinstance(section_questions, dict):
                section_questions = {}
            section_questions[canonical_key] = result
            parsed_json["section_questions"] = section_questions
            supabase.table("resume_data").update({
                "parsed_json": parsed_json
            }).eq("user_id", user_id).execute()
            storage_location = "resume_data"

        logger.info("Saved %s questions for '%s' to %s (user: %s)", result["total_questions"], section_name, storage_location, user_id)
    except Exception as save_err:
        logger.warning("Dedicated section bank save failed; trying resume_data cache: %s", save_err)
        try:
            section_questions = parsed_json.get("section_questions") or {}
            if not isinstance(section_questions, dict):
                section_questions = {}
            section_questions[canonical_key] = result
            parsed_json["section_questions"] = section_questions
            supabase.table("resume_data").update({
                "parsed_json": parsed_json
            }).eq("user_id", user_id).execute()
            storage_location = "resume_data"
        except Exception as fallback_err:
            logger.warning("Fallback section bank save also failed: %s", fallback_err)

    return {
        **result,
        "cached": False,
        "cache_storage": storage_location,
    }
