# # backend/services/chatbot/llm.py
from services.llm_service import generate_llm_text
import os
from dotenv import load_dotenv
from langchain_google_genai import ChatGoogleGenerativeAI

load_dotenv()

api_key = os.getenv("GEMINI_API_KEY")

# 1. Standard Chatbot LLM (Conversational)
llm = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",
    google_api_key=api_key,
    temperature=0.7,
)

# 2. Specialized Mock Interview Evaluator LLM (Deterministic + Low Temp)
interview_llm = ChatGoogleGenerativeAI(
    model="gemini-2.5-flash",
    google_api_key=api_key,
    temperature=0.2,
)

def generate_chat_reply(messages: list[dict[str, str]]) -> str:
    """Chat entry point backed by Groq with Gemini fallback."""
    return generate_llm_text(messages)


# backend/services/chatbot/llm.py

# from services.llm_service import generate_llm_text
# import os
# from dotenv import load_dotenv
# from langchain_groq import ChatGroq

# load_dotenv()

# groq_api_key = os.getenv("GROQ_API_KEY")


# # 1. Standard Chatbot LLM
# llm = ChatGroq(
#     model="openai/gpt-oss-20b",
#     api_key=groq_api_key,
#     temperature=0.7,
# )


# # 2. Mock Interview LLM
# interview_llm = ChatGroq(
#     model="openai/gpt-oss-20b",
#     api_key=groq_api_key,
#     temperature=0.2,
# )


# def generate_chat_reply(messages: list[dict[str, str]]) -> str:
#     """Chat entry point backed by Groq with Gemini fallback."""
#     return generate_llm_text(messages)