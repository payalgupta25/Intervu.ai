# backend/services/chatbot/llm.py
import os
from dotenv import load_dotenv
from services.llm_service import generate_llm_text

load_dotenv()

groq_api_key = os.getenv("GROQ_API_KEY")
gemini_api_key = os.getenv("GEMINI_API_KEY")

# if groq_api_key:
#     from langchain_groq import ChatGroq

#     class StructuredChatGroq(ChatGroq):
#         def with_structured_output(self, schema, **kwargs):
#             if "method" not in kwargs:
#                 kwargs["method"] = "json_mode"
#             return super().with_structured_output(schema, **kwargs)

#     llm = StructuredChatGroq(
#         model=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
#         api_key=groq_api_key,
#         temperature=0.7,
#     )

#     interview_llm = StructuredChatGroq(
#         model=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
#         api_key=groq_api_key,
#         temperature=0.2,
#     )
# elif gemini_api_key:
from langchain_google_genai import ChatGoogleGenerativeAI
llm = ChatGoogleGenerativeAI(
    model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
    google_api_key=gemini_api_key,
    temperature=0.7,
)
interview_llm = ChatGoogleGenerativeAI(
    model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
    google_api_key=gemini_api_key,
    temperature=0.2,
)
# else:
#     raise RuntimeError("Neither GROQ_API_KEY nor GEMINI_API_KEY is configured")


def generate_chat_reply(messages: list[dict[str, str]]) -> str:
    """Chat entry point backed by Groq with Gemini fallback."""
    return generate_llm_text(messages)


def get_agent_chat_model(*, streaming=False):
    """Return a tool-calling chat model using the configured chat provider order."""
    if groq_api_key:
        from langchain_groq import ChatGroq
        return ChatGroq(
            model=os.getenv("GROQ_MODEL", "openai/gpt-oss-120b"),
            api_key=groq_api_key,
            temperature=0.2,
            streaming=streaming,
        )
    if gemini_api_key:
        return ChatGoogleGenerativeAI(
            model=os.getenv("GEMINI_MODEL", "gemini-3.5-flash-lite"),
            google_api_key=gemini_api_key,
            temperature=0.7,
            streaming=streaming,
        )
    raise RuntimeError("No LLM provider is configured. Set GROQ_API_KEY or GEMINI_API_KEY.")
