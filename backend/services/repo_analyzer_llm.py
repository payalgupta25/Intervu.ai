import json
import logging
import os
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage, HumanMessage
from services.observability import langsmith_trace

logger = logging.getLogger(__name__)

def format_sse(data_dict):
    """Helper function to format strings for React's EventSource/fetch reader"""
    return f"data: {json.dumps(data_dict)}\n\n"

def analyze_repo_structure_stream(repo_files: dict):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        yield format_sse({"type": "error", "message": "GEMINI_API_KEY is missing in .env."})
        return

    # Keep repo analysis on a dedicated, current model setting. This avoids
    # silently inheriting stale model IDs from unrelated LLM features.
    model_name = os.getenv("GEMINI_REPO_MODEL", "gemini-3.5-flash-lite")
    try:
        llm = ChatGoogleGenerativeAI(
            model=model_name,
            temperature=0.3,
            google_api_key=api_key,
            max_retries=2,
        )
    except Exception:
        logger.exception("Could not initialize repository analysis model %s", model_name)
        yield format_sse({"type": "error", "message": "Repository analysis is temporarily unavailable. Check the server model configuration."})
        return
    
    system_prompt = """
    You are a Staff-Level Software Architect conducting a senior-level technical interview based on a candidate's GitHub project.
    Analyze the provided codebase and generate realistic, high-level interview questions.

    CRITICAL RULES FOR INTERVIEW QUESTIONS:
    1. NEVER ask about specific lines of code, variable names, or minor syntax (e.g., do not ask about `process.exit(1)`).
    2. Focus on REAL interview topics: 
       - Technology choices (Why use this specific LLM, framework, or database?)
       - System Architecture & Data Flow
       - Handling bottlenecks, edge cases, and scalability
       - Security, best practices, and integration strategies
    3. Keep questions concise and conversational, exactly how a real interviewer asks them.
    4. Generate exactly ONE focused question per file, with a concise but useful "ideal_answer".

    You MUST respond with ONLY valid JSON matching this exact structure:
    {
      "analyzed_files": [
        {
          "file_path": "path/to/file",
          "detailed_explanation": "Brief overview of what this module handles in the grand scheme of the project.",
          "related_files_and_connections": "Main dependencies or modules it interacts with.",
          "data_flow": "How data moves through this part of the architecture.",
          "interview_questions": [
            {
              "question": "A realistic, high-level architectural or tech-stack question.",
              "ideal_answer": "A detailed, expert-level answer explaining the 'why' and 'how' behind the approach."
            }
          ]
        }
      ]
    }
    """

    all_analyzed_files = []
    file_items = list(repo_files.items())
    if not file_items:
        yield format_sse({"type": "error", "message": "No supported source or configuration files were found."})
        return
    
    batch_size = 16
    total_batches = (len(file_items) + batch_size - 1) // batch_size
    failed_batches = 0

    yield format_sse({"type": "progress", "message": f"[AI] Chunking repository into {total_batches} logical batches..."})

    for i in range(0, len(file_items), batch_size):
        current_batch_num = (i // batch_size) + 1
        batch = file_items[i:i + batch_size]
        
        batch_context = ""
        for path, content in batch:
            batch_context += f"\n--- FILE: {path} ---\n{content[:3500]}\n"
            
        user_prompt = f"Analyze this batch:\n{batch_context}"
        
        try:
            messages = [SystemMessage(content=system_prompt), HumanMessage(content=user_prompt)]
            with langsmith_trace("repository_analysis_batch", tags=["llm", "repository-analysis"]):
                response = llm.invoke(messages)
            content = response.content
            if isinstance(content, list):
                content = "\n".join(
                    block.get("text", "") for block in content
                    if isinstance(block, dict) and block.get("type") == "text"
                )
            content = str(content).strip()

            if content.startswith("```"):
                content = content.split("\n", 1)[-1]
                if content.rstrip().endswith("```"):
                    content = content.rstrip()[:-3]
            json_start = content.find("{")
            if json_start < 0:
                raise ValueError("Model response did not contain a JSON object")
            batch_json, _ = json.JSONDecoder().raw_decode(content[json_start:])
            analyzed_files = batch_json.get("analyzed_files")
            if not isinstance(analyzed_files, list):
                raise ValueError("Model response is missing analyzed_files")
            all_analyzed_files.extend(
                item for item in analyzed_files
                if isinstance(item, dict) and item.get("file_path")
            )
                
            yield format_sse({"type": "progress", "message": f"[AI] Deep semantic analysis: Batch {current_batch_num}/{total_batches} complete..."})
            
        except Exception:
            failed_batches += 1
            logger.exception("Repository analysis batch %s/%s failed", current_batch_num, total_batches)
            yield format_sse({"type": "progress", "message": f"[Warning] Batch {current_batch_num}/{total_batches} failed; continuing with remaining files."})

    if not all_analyzed_files:
        yield format_sse({
            "type": "error",
            "message": "AI analysis could not produce results. Check the configured Gemini model and API key, then retry.",
        })
        return

    yield format_sse({
        "type": "analysis_result",
        "data": {
            "repository_deep_analysis": all_analyzed_files,
            "total_files_analyzed": len(all_analyzed_files),
            "failed_batches": failed_batches,
        }
    })
