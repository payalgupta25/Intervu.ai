# backend/services/interview/context_builder.py


from config import supabase


# ---------------------------------------------------------
# Fields that are NOT needed by the interview context
# ---------------------------------------------------------

EXCLUDED_KEYS = {
    "questions",
    "question",
    "question_bank",
    "interview_questions",
    "generated_questions",
    "practice_questions",
}


# ---------------------------------------------------------
# Generic recursive cleaner
# ---------------------------------------------------------

def _remove_unwanted_fields(data):
    """
    Recursively remove interview/question-generation fields
    from dictionaries and lists.

    Everything else is preserved exactly as it is.
    """

    if isinstance(data, dict):

        cleaned = {}

        for key, value in data.items():

            # Normalize key so variants like
            # "Questions", "QUESTION_BANK", etc. are handled.
            normalized_key = str(key).strip().lower()

            if normalized_key in EXCLUDED_KEYS:
                continue

            cleaned[key] = _remove_unwanted_fields(value)

        return cleaned

    if isinstance(data, list):

        return [
            _remove_unwanted_fields(item)
            for item in data
        ]

    # Strings, numbers, booleans, None, etc.
    # are already safe to keep.
    return data


# ---------------------------------------------------------
# Resume context
# ---------------------------------------------------------

def _build_resume_context(parsed_json):
    """
    Keep the complete parsed resume structure while removing
    question/interview-generation data.

    No LLM call.
    No summarization.
    No restructuring.
    """

    if not isinstance(parsed_json, dict):
        return {}

    return _remove_unwanted_fields(parsed_json)


# ---------------------------------------------------------
# Repository context
# ---------------------------------------------------------

def _build_repository_context(repo_row):
    """
    Keep the complete repository analysis while removing
    question/interview-generation data.
    """

    if not isinstance(repo_row, dict):
        return None

    repo_url = repo_row.get("repo_url")
    analysis_data = repo_row.get("analysis_data")

    cleaned_analysis = _remove_unwanted_fields(
        analysis_data
    )

    return {
        "repo_url": repo_url,
        "analysis": cleaned_analysis
    }


# ---------------------------------------------------------
# Main context builder
# ---------------------------------------------------------

def build_interview_context_brief(user_id: str) -> dict:
    """
    Build a compact interview context from already existing
    structured resume and repository data.

    IMPORTANT:
    - No LLM calls
    - No summarization
    - No generated information
    - No technology detection
    - No information fabrication

    Existing structured information is preserved and only
    unnecessary question-generation fields are removed.
    """

    if not user_id:
        return {
            "resume": {},
            "repositories": []
        }

    # =====================================================
    # 1. Fetch resume
    # =====================================================

    resume_result = (
        supabase
        .table("resume_data")
        .select("parsed_json")
        .eq("user_id", user_id)
        .limit(1)
        .execute()
    )

    parsed_json = {}

    if resume_result.data:

        raw_resume = resume_result.data[0].get(
            "parsed_json"
        )

        if isinstance(raw_resume, dict):
            parsed_json = raw_resume

    resume_context = _build_resume_context(
        parsed_json
    )

    # =====================================================
    # 2. Fetch ALL repository analyses
    # =====================================================

    repo_result = (
        supabase
        .table("repo_analyses")
        .select("repo_url, analysis_data")
        .eq("user_id", user_id)
        .execute()
    )

    repositories = []

    for repo_row in repo_result.data or []:

        repository = _build_repository_context(
            repo_row
        )

        if repository is not None:
            repositories.append(repository)

    # =====================================================
    # 3. Final context
    # =====================================================

    return {
        "resume": resume_context,
        "repositories": repositories
    }