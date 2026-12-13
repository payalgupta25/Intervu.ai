"""Opt-in, privacy-conscious LangSmith tracing for backend AI workflows."""

from contextlib import contextmanager
import os

from langsmith import Client, agent_address, tracing_context
from langsmith.run_helpers import get_current_run_tree

_client = None
_SAFE_LABEL_KEYS = {
    "role", "type", "tool", "tool_name", "function_name", "model",
    "provider", "status", "workflow", "finish_reason",
}
_SAFE_LABEL_VALUES = {
    "role": {"system", "user", "assistant", "human", "ai", "tool"},
    "type": {"system", "human", "ai", "tool", "text", "image", "tool_call", "tool_result"},
    "tool": {"search_my_resume", "search_my_repository_analyses", "search_intervu_help"},
    "tool_name": {"search_my_resume", "search_my_repository_analyses", "search_intervu_help"},
    "function_name": {"search_my_resume", "search_my_repository_analyses", "search_intervu_help"},
    "provider": {"groq", "gemini"},
    "status": {"running", "completed", "success", "error"},
    "finish_reason": {"stop", "tool_calls", "length"},
}


def _redact_trace_value(value, key=None):
    """Keep trace structure useful while replacing arbitrary text with its length."""
    if isinstance(value, dict):
        return {
            str(item_key): _redact_trace_value(item_value, str(item_key).lower())
            for item_key, item_value in list(value.items())[:40]
        }
    if isinstance(value, (list, tuple)):
        items = [_redact_trace_value(item) for item in value[:30]]
        if len(value) > 30:
            items.append({"omitted_items": len(value) - 30})
        return items
    if isinstance(value, str):
        safe_value = value.lower()
        known_label = safe_value in _SAFE_LABEL_VALUES.get(key, set())
        known_model = key == "model" and (
            safe_value.startswith("chatgroq")
            or safe_value.startswith("chatgooglegenerativeai")
            or safe_value.startswith("openai/")
            or safe_value.startswith("gemini-")
        )
        known_workflow = key == "workflow" and safe_value in {
            "chat_agent", "chat_agent_request", "interview_start", "interview_answer",
            "skill_question_generation", "repository_analysis_batch",
            "direct_llm_text", "direct_llm_json", "speech_transcription",
        }
        if key in _SAFE_LABEL_KEYS and (known_label or known_model or known_workflow) and len(value) <= 120:
            return value
        return f"[redacted text: {len(value)} characters]"
    if isinstance(value, bytes):
        return f"[redacted binary: {len(value)} bytes]"
    if value is None or isinstance(value, (bool, int, float)):
        return value
    return f"[redacted {type(value).__name__}]"


def _redact_trace_payload(payload):
    if isinstance(payload, dict):
        return _redact_trace_value(payload)
    return {"data": _redact_trace_value(payload)}


def _enabled():
    tracing = os.getenv("LANGSMITH_TRACING", "false").strip().lower() == "true"
    api_key = os.getenv("LANGSMITH_API_KEY") or os.getenv("LANGCHAIN_API_KEY")
    return tracing and bool(api_key)


def _get_client():
    global _client
    if _client is None:
        _client = Client(
            api_key=os.getenv("LANGSMITH_API_KEY") or os.getenv("LANGCHAIN_API_KEY"),
            api_url=os.getenv("LANGSMITH_ENDPOINT") or None,
            hide_inputs=_redact_trace_payload,
            hide_outputs=_redact_trace_payload,
        )
    return _client


@contextmanager
def langsmith_trace(operation, *, tags=None):
    """Enable one named trace scope when LangSmith is configured; otherwise no-op."""
    if not _enabled():
        # Explicitly disable inherited/environment tracing if configuration is
        # incomplete, so decorators never try to create a default client.
        with tracing_context(enabled=False):
            yield
        return

    trace_options = {
        "enabled": True,
        "client": _get_client(),
        "tags": ["intervu-ai", *(tags or [])],
        "metadata": {"workflow": operation},
    }
    if os.getenv("LANGSMITH_AGENT_ID") and os.getenv("LANGSMITH_AGENT_ENVIRONMENT"):
        # Agent addressing and project addressing are mutually exclusive.
        trace_options["address"] = agent_address(
            os.environ["LANGSMITH_AGENT_ID"],
            os.environ["LANGSMITH_AGENT_ENVIRONMENT"],
        )
    else:
        trace_options["project_name"] = os.getenv("LANGSMITH_PROJECT", "intervu-ai")

    with tracing_context(**trace_options):
        yield


def record_llm_usage(provider, model, input_tokens=None, output_tokens=None, total_tokens=None):
    """Attach provider-reported token counts to the active LLM trace, when available."""
    run = get_current_run_tree()
    if run is None:
        return
    usage = {"provider": provider, "model": model}
    if input_tokens is not None:
        usage["input_tokens"] = input_tokens
    if output_tokens is not None:
        usage["output_tokens"] = output_tokens
    if total_tokens is not None:
        usage["total_tokens"] = total_tokens
    run.add_metadata({"token_usage": usage})
