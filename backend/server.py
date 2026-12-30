"""FastAPI backend powered by the Google Antigravity Python SDK + 1:1 History Mirror."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, AsyncGenerator

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from backend import discovery, history_sync, store

try:
    from google.antigravity import Agent, CapabilitiesConfig, LocalAgentConfig

    SDK_AVAILABLE = True
except ImportError:
    SDK_AVAILABLE = False

app = FastAPI(title="Antigravity iPad OS Backend", version="0.3.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


class CreateProjectRequest(BaseModel):
    name: str
    workspacePath: str
    tint: str = "blogBlue"


class CreateThreadRequest(BaseModel):
    title: str | None = None


class ImportHistoryRequest(BaseModel):
    content: str
    format: str = "auto"
    title: str | None = None


class SyncHistoryRequest(BaseModel):
    extraRoot: str | None = None


class ToggleSkillRequest(BaseModel):
    skillName: str
    enabled: bool


class ChatMessage(BaseModel):
    role: str
    text: str


class ChatStreamRequest(BaseModel):
    mode: str  # "project" or "mcp"
    prompt: str
    projectId: str | None = None
    threadId: str | None = None
    mcpApp: str | None = None
    pageUrl: str | None = None
    pageTitle: str | None = None
    pageSnippet: str | None = None
    history: list[ChatMessage] = []
    enableWriteTools: bool = False


def _sse(payload: dict[str, Any]) -> str:
    return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "sdkInstalled": SDK_AVAILABLE,
        "apiKeyConfigured": bool(os.environ.get("GEMINI_API_KEY")),
        "mcp": discovery.discover_mcp_config(),
    }


@app.get("/api/catalog")
def get_catalog() -> dict[str, Any]:
    data = store.load_data()
    workspaces = [p.get("workspacePath", "") for p in data.get("projects", []) if p.get("workspacePath")]
    return discovery.build_catalog(workspaces)


@app.get("/api/projects")
def get_projects() -> dict[str, Any]:
    return store.load_projects_with_mirror()


@app.get("/api/history")
def get_history_status() -> dict[str, Any]:
    data = store.load_data()
    return history_sync.sync_local_antigravity_history(data.get("projects", []))


@app.post("/api/history/sync")
def trigger_history_sync(req: SyncHistoryRequest) -> dict[str, Any]:
    if req.extraRoot and req.extraRoot.strip():
        history_sync.add_sync_root(req.extraRoot.strip())
    return store.load_projects_with_mirror()


@app.post("/api/projects")
def create_project(req: CreateProjectRequest) -> dict[str, Any]:
    project = store.add_project(req.name, req.workspacePath, req.tint)
    return {"project": project}


@app.post("/api/projects/{project_id}/threads")
def create_project_thread(project_id: str, req: CreateThreadRequest) -> dict[str, Any]:
    thread = store.create_thread(project_id, req.title)
    if not thread:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"thread": thread}


@app.post("/api/projects/{project_id}/import-history")
def import_project_history(project_id: str, req: ImportHistoryRequest) -> dict[str, Any]:
    thread = store.import_thread(project_id, req.content, fmt=req.format, title=req.title)
    if not thread:
        raise HTTPException(status_code=400, detail="Could not parse transcript content or project not found")
    return {"thread": thread}


@app.post("/api/projects/{project_id}/skills")
def update_project_skill(project_id: str, req: ToggleSkillRequest) -> dict[str, Any]:
    skills = store.toggle_project_skill(project_id, req.skillName, req.enabled)
    if skills is None:
        raise HTTPException(status_code=404, detail="Project not found")
    return {"projectId": project_id, "skills": skills}


@app.get("/api/mcp-config")
def get_mcp_config() -> dict[str, Any]:
    return discovery.discover_mcp_config()


def _build_system_and_prompt(req: ChatStreamRequest) -> tuple[str, str]:
    history_lines = []
    for msg in req.history[-16:]:
        speaker = "User" if msg.role == "user" else "Assistant"
        history_lines.append(f"{speaker}: {msg.text}")
    history_block = "\n".join(history_lines)

    if req.mode == "project":
        data = store.load_data()
        proj = next((p for p in data["projects"] if p["id"] == req.projectId), None)
        workspace = proj["workspacePath"] if proj else str(Path.home())
        proj_title = proj["fullTitle"] if proj else (req.projectId or "Project")
        mounted_skills = proj.get("skills", []) if proj else []
        skills_note = (
            f" Mounted project skills: {', '.join(mounted_skills)}."
            if mounted_skills
            else ""
        )
        system_instructions = (
            f"You are Antigravity assisting the user inside project '{proj_title}' "
            f"(workspace: {workspace}).{skills_note} Use the prior conversation history to give concise, "
            "accurate follow-up answers and actionable next steps."
        )
    else:
        app_name = (req.mcpApp or "App").upper()
        system_instructions = (
            f"You are Antigravity's embedded AI assistant inside the {app_name} app view. "
            "The user is viewing a live web app right beside this dialog. "
            "Use the live page URL, title, and snippet provided to answer concisely or perform MCP tasks."
        )

    parts = []
    if req.pageUrl or req.pageTitle:
        parts.append(f"[Live View Context]\nTitle: {req.pageTitle or ''}\nURL: {req.pageUrl or ''}")
    if req.pageSnippet:
        parts.append(f"[Visible Page Excerpt]\n{req.pageSnippet[:2500]}")
    if history_block:
        parts.append(f"[Prior Chat History]\n{history_block}")
    parts.append(f"[Current User Request]\n{req.prompt}")

    return system_instructions, "\n\n".join(parts)


async def _stream_agent_response(req: ChatStreamRequest) -> AsyncGenerator[str, None]:
    if req.mode == "project" and req.projectId and req.threadId:
        store.append_message(req.projectId, req.threadId, "user", req.prompt)

    if not SDK_AVAILABLE:
        fallback = (
            "Antigravity Python SDK (`google-antigravity`) is not installed in this Python environment yet.\n\n"
            "Run:\n  pip install google-antigravity\n  export GEMINI_API_KEY=\"your_key\"\n"
            "and restart `./start-mac.sh` to enable live agent streaming."
        )
        yield _sse({"type": "token", "text": fallback})
        if req.mode == "project" and req.projectId and req.threadId:
            store.append_message(req.projectId, req.threadId, "agent", fallback)
        yield _sse({"type": "done"})
        return

    if not os.environ.get("GEMINI_API_KEY"):
        fallback = (
            "`GEMINI_API_KEY` is not set in your environment.\n\n"
            "Export it before launching:\n  export GEMINI_API_KEY=\"your_api_key_here\"\n  ./start-mac.sh"
        )
        yield _sse({"type": "token", "text": fallback})
        if req.mode == "project" and req.projectId and req.threadId:
            store.append_message(req.projectId, req.threadId, "agent", fallback)
        yield _sse({"type": "done"})
        return

    system_instructions, full_prompt = _build_system_and_prompt(req)
    collected: list[str] = []

    try:
        config_kwargs: dict[str, Any] = {"system_instructions": system_instructions}
        if req.enableWriteTools:
            config_kwargs["capabilities"] = CapabilitiesConfig()

        config = LocalAgentConfig(**config_kwargs)
        async with Agent(config) as agent:
            response = await agent.chat(full_prompt)
            async for token in response:
                collected.append(token)
                yield _sse({"type": "token", "text": token})

        final_text = "".join(collected).strip()
        if final_text and req.mode == "project" and req.projectId and req.threadId:
            store.append_message(req.projectId, req.threadId, "agent", final_text)
        yield _sse({"type": "done"})
    except Exception as exc:
        err_msg = f"Antigravity SDK error: {exc}"
        yield _sse({"type": "error", "message": err_msg})
        yield _sse({"type": "done"})


@app.post("/api/chat/stream")
async def chat_stream(req: ChatStreamRequest) -> StreamingResponse:
    return StreamingResponse(
        _stream_agent_response(req),
        media_type="text/event-stream",
        headers={"Cache-Control": "no-cache", "X-Accel-Buffering": "no"},
    )
