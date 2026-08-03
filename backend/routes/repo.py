import json
import asyncio
from fastapi import APIRouter, HTTPException
from fastapi.responses import StreamingResponse
from pydantic import BaseModel
from config import supabase
from services.github_service import clone_repo
from services.repo_analyzer_llm import analyze_repo_structure_stream

router = APIRouter()

class RepoRequest(BaseModel):
    repo_url: str
    user_id: str


@router.post("/analyze/stream")
async def analyze_repo_stream(request: RepoRequest):
    async def event_generator():
        try:
            yield f"data: {json.dumps({'type': 'progress', 'message': '[System] Validating request...'})}\n\n"
            
            # 1. Check the 5-Repo Limit
            count_response = supabase.table('repo_analyses').select('id', count='exact').eq('user_id', request.user_id).execute()
            if count_response.count is not None and count_response.count >= 5:
                yield f"data: {json.dumps({'type': 'error', 'message': 'Limit reached. Please delete an existing repository analysis first.'})}\n\n"
                return

            # 2. Clone the repo (FIXED: used request.repo_url instead of url)
            yield f"data: {json.dumps({'type': 'progress', 'message': f'[System] Cloning repository {request.repo_url}...'})}\n\n"
            raw_files = clone_repo(request.repo_url)
            
            if not raw_files:
                yield f"data: {json.dumps({'type': 'error', 'message': 'No readable files found in the repository.'})}\n\n"
                return
                
            yield f"data: {json.dumps({'type': 'progress', 'message': f'[System] Extracted {len(raw_files)} files. Starting AI analysis...'})}\n\n"

            # 3. Stream the LLM Analysis Progress (FIXED: Yield string directly, don't parse as dict)
            analysis_json = None
            for update_string in analyze_repo_structure_stream(raw_files):
                yield update_string # Sidha yield karo kyunki ye already 'data: {...}\n\n' format mein hai
                
                # Database mein save karne ke liye 'complete' wale chunk se JSON nikal lo
                if '"type": "complete"' in update_string:
                    try:
                        clean_json = update_string.replace('data: ', '').strip()
                        parsed_data = json.loads(clean_json)
                        analysis_json = parsed_data.get("data", {}).get("repository_deep_analysis", [])
                    except:
                        pass

            # 4. Save to Database
            yield f"data: {json.dumps({'type': 'progress', 'message': '[Database] Saving deep analysis to Supabase...'})}\n\n"
            insert_response = supabase.table('repo_analyses').insert({
                "user_id": request.user_id,
                "repo_url": request.repo_url,
                "analysis_data": analysis_json
            }).execute()

            # 5. Finish Stream
            data_id = insert_response.data[0]['id']
            yield f"data: {json.dumps({'type': 'complete', 'message': '[Success] Repository ready.', 'data': {'data_id': data_id}})}\n\n"

        except Exception as e:
            # FIXED: Always include 'type': 'error' so frontend can catch it
            yield f"data: {json.dumps({'type': 'error', 'message': f'Fatal error: {str(e)}'})}\n\n"

    return StreamingResponse(event_generator(), media_type="text/event-stream")