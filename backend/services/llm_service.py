import os
import json
import re
import time
import logging
from openai import OpenAI
from groq import Groq
from dotenv import load_dotenv

load_dotenv()

logger = logging.getLogger("llm_service")

OLLAMA_BASE_URL = os.getenv("OLLAMA_BASE_URL", "http://localhost:11434/v1")
OLLAMA_MODEL = os.getenv("OLLAMA_MODEL", "llama3.1:8b")

ollama_client = OpenAI(
    base_url=OLLAMA_BASE_URL,
    api_key="ollama"
)

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.1-8b-instant")
groq_client = Groq(api_key=GROQ_API_KEY) if GROQ_API_KEY else None


def clean_json_string(text: str) -> str:
    match = re.search(r"\{.*\}", text, re.DOTALL)
    if match:
        text = match.group(0)
    return text.replace("\r\n", "\n").replace("\r", "\n")


def generate_llm_json(prompt: str, system_prompt: str = "You are a helpful assistant.") -> dict:
    
    # 1. TRY GROQ WITH RETRY
    if groq_client:
        for attempt in range(2):
            try:
                response = groq_client.chat.completions.create(
                    model=GROQ_MODEL,
                    messages=[
                        {"role": "system", "content": system_prompt + " Return ONLY valid JSON."},
                        {"role": "user", "content": prompt}
                    ],
                    response_format={"type": "json_object"},
                    temperature=0.1
                )
                content = response.choices[0].message.content
                return json.loads(clean_json_string(content))
            except Exception as groq_err:
                if "429" in str(groq_err) and attempt == 0:
                    time.sleep(2) # Brief wait before retrying or failing over
                    continue
                logger.warning(f"Groq unavailable/rate limited: {groq_err}. Switching to Local Ollama.")
                break

    # 2. LOCAL OLLAMA FALLBACK
    try:
        response = ollama_client.chat.completions.create(
            model=OLLAMA_MODEL,
            messages=[
                {"role": "system", "content": system_prompt + " Return ONLY valid JSON."},
                {"role": "user", "content": prompt}
            ],
            response_format={"type": "json_object"},
            temperature=0.1
        )
        content = response.choices[0].message.content
        return json.loads(clean_json_string(content))
    except Exception as ollama_err:
        logger.error(f"Ollama local execution failed: {ollama_err}")
        raise RuntimeError("All LLM providers failed.")