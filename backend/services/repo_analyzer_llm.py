import json
import os
import time
from langchain_google_genai import ChatGoogleGenerativeAI
from langchain_core.messages import SystemMessage, HumanMessage
from services.observability import langsmith_trace

def format_sse(data_dict):
    """Helper function to format strings for React's EventSource/fetch reader"""
    return f"data: {json.dumps(data_dict)}\n\n"

def analyze_repo_structure_stream(repo_files: dict):
    api_key = os.getenv("GEMINI_API_KEY")
    if not api_key:
        yield format_sse({"type": "error", "message": "GEMINI_API_KEY is missing in .env."})
        return

    # Using Gemini 1.5 Flash
    llm = ChatGoogleGenerativeAI(model="gemini-2.5-flash", temperature=0.3, google_api_key=api_key)
    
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
    4. Provide a detailed, highly accurate "ideal_answer" for each question so the candidate can learn.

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
            },
            {
              "question": "Another realistic question focusing on edge cases, workflows, or frameworks used.",
              "ideal_answer": "The ideal technical response for this question."
            }
          ]
        }
      ]
    }
    """

    all_analyzed_files = []
    file_items = list(repo_files.items())
    
    # Large batch size for Gemini
    batch_size = 20 
    total_batches = (len(file_items) + batch_size - 1) // batch_size

    yield format_sse({"type": "progress", "message": f"[AI] Chunking repository into {total_batches} logical batches..."})

    for i in range(0, len(file_items), batch_size):
        current_batch_num = (i // batch_size) + 1
        batch = file_items[i:i + batch_size]
        
        batch_context = ""
        for path, content in batch:
            batch_context += f"\n--- FILE: {path} ---\n{content[:5000]}\n"
            
        user_prompt = f"Analyze this batch:\n{batch_context}"
        
        try:
            messages = [SystemMessage(content=system_prompt), HumanMessage(content=user_prompt)]
            with langsmith_trace("repository_analysis_batch", tags=["llm", "repository-analysis"]):
                response = llm.invoke(messages)
            content = response.content.strip()

            if content.startswith("```json"): content = content[7:]
            if content.startswith("```"): content = content[3:]
            if content.endswith("```"): content = content[:-3]
                
            batch_json = json.loads(content.strip())
            if "analyzed_files" in batch_json:
                all_analyzed_files.extend(batch_json["analyzed_files"])
                
            yield format_sse({"type": "progress", "message": f"[AI] Deep semantic analysis: Batch {current_batch_num}/{total_batches} complete..."})
            
        except Exception as e:
            error_msg = str(e).replace('\n', ' ')
            print(f"BATCH ERROR: {error_msg}")
            yield format_sse({"type": "progress", "message": f"[Warning] Skipped batch {current_batch_num}. Error: {error_msg[:50]}..."})
        
        time.sleep(2) 

    yield format_sse({
        "type": "complete", 
        "data": {
            "repository_deep_analysis": all_analyzed_files,
            "total_files_analyzed": len(all_analyzed_files)
        }
    })
