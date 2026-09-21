from services.llm_service import generate_llm_text


def generate_chat_reply(messages: list[dict[str, str]]) -> str:
    """Chat entry point backed by Groq with Gemini fallback."""
    return generate_llm_text(messages)
