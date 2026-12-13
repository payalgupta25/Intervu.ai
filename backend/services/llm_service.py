"""Provider layer shared by resume parsing, question generation and chat."""
import json
import logging
import os
import re
import time
from typing import Any

from dotenv import load_dotenv
from groq import Groq
from langsmith import traceable

from services.observability import langsmith_trace, record_llm_usage

load_dotenv()

logger = logging.getLogger("llm_service")
GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL", "openai/gpt-oss-120b")
GEMINI_API_KEY = os.getenv("GEMINI_API_KEY")
GEMINI_MODEL = os.getenv("GEMINI_MODEL", "gemini-3.5-flash")


def clean_json_string(text: str) -> str:
    text = re.sub(r"^```(?:json)?\s*|\s*```$", "", text.strip(), flags=re.IGNORECASE)
    match = re.search(r"\{.*\}", text, re.DOTALL)
    return (match.group(0) if match else text).replace("\r\n", "\n").replace("\r", "\n")


@traceable(name="Groq completion", run_type="llm")
def _groq_completion(messages: list[dict[str, str]], *, json_mode: bool) -> str:
    if not GROQ_API_KEY:
        raise RuntimeError("GROQ_API_KEY is not configured")
    kwargs: dict[str, Any] = {"model": GROQ_MODEL, "messages": messages, "temperature": 0.2}
    if json_mode:
        kwargs["response_format"] = {"type": "json_object"}
    response = Groq(api_key=GROQ_API_KEY, timeout=60.0, max_retries=0).chat.completions.create(**kwargs)
    usage = response.usage
    if usage:
        record_llm_usage("groq", kwargs["model"], usage.prompt_tokens,
                         usage.completion_tokens, usage.total_tokens)
    return response.choices[0].message.content or ""


@traceable(name="Gemini completion", run_type="llm")
def _gemini_completion(messages: list[dict[str, str]], *, json_mode: bool) -> str:
    if not GEMINI_API_KEY:
        raise RuntimeError("GEMINI_API_KEY is not configured")
    # Lazy import keeps a Groq-only deployment from failing at startup.
    from google import genai
    from google.genai import types
    transcript = "\n\n".join(f"{m['role'].upper()}: {m['content']}" for m in messages)
    config: dict[str, Any] = {"temperature": 0.2}
    if json_mode:
        config["response_mime_type"] = "application/json"
    # Keep the client strongly referenced for the whole request. Creating it
    # inline can let google-genai/httpx close its transport while a request is
    # still being sent, especially across concurrent worker threads.
    with genai.Client(
        api_key=GEMINI_API_KEY,
        http_options=types.HttpOptions(timeout=60_000),
    ) as client:
        response = client.models.generate_content(
            model=GEMINI_MODEL, contents=transcript, config=config
        )
    usage = response.usage_metadata
    if usage:
        record_llm_usage("gemini", GEMINI_MODEL,
                         getattr(usage, "prompt_token_count", None),
                         getattr(usage, "candidates_token_count", None),
                         getattr(usage, "total_token_count", None))
    if not response.text:
        raise RuntimeError("Gemini returned an empty response")
    return response.text


def _generate(messages: list[dict[str, str]], *, json_mode: bool) -> str:
    errors = []
    for provider in (_groq_completion, _gemini_completion):
        for attempt in range(2):
            try:
                return provider(messages, json_mode=json_mode)
            except Exception as exc:
                if "429" in str(exc) and attempt == 0:
                    # Don't immediately repeat a Groq request when it has
                    # explicitly exhausted TPM; use the independent Gemini
                    # fallback instead. If Groq is the only configured
                    # provider, honor its advertised reset delay.
                    if provider is _groq_completion and GEMINI_API_KEY:
                        logger.warning("Groq rate limit reached; falling back to Gemini")
                        break
                    retry_after = getattr(getattr(exc, "response", None), "headers", {}).get("retry-after")
                    delay_match = re.search(r"try again in\s+([0-9.]+)s", str(exc), re.IGNORECASE)
                    try:
                        delay = float(retry_after) if retry_after else float(delay_match.group(1)) if delay_match else 5.0
                    except (TypeError, ValueError):
                        delay = 5.0
                    time.sleep(min(max(delay, 1.0), 60.0))
                    continue
                logger.warning("%s failed: %s", provider.__name__, exc)
                errors.append(str(exc))
                break
    raise RuntimeError("No LLM provider is available. Set GROQ_API_KEY or GEMINI_API_KEY. " + " | ".join(errors))


def generate_llm_text(messages: list[dict[str, str]]) -> str:
    with langsmith_trace("direct_llm_text", tags=["llm", "direct-provider"]):
        return _generate(messages, json_mode=False)


def generate_llm_json(prompt: str, system_prompt: str = "You are a helpful assistant.") -> dict:
    messages = [
        {"role": "system", "content": system_prompt + " Return only valid JSON."},
        {"role": "user", "content": prompt},
    ]
    with langsmith_trace("direct_llm_json", tags=["llm", "direct-provider"]):
        return json.loads(clean_json_string(_generate(messages, json_mode=True)))
