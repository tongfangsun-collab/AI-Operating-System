"""FastAPI backend powered by the Google Antigravity Python SDK."""

from __future__ import annotations

import json
import os
from pathlib import Path
from typing import Any, AsyncGenerator

from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from pydantic import BaseModel

from backend import store

try:
    from google.antigravity import Agent, CapabilitiesConfig, LocalAgentConfig

    SDK_AVAILABLE = True
except ImportError:
    SDK_AVAILABLE = False

app = FastAPI(title="Antigravity iPad OS Backend", version="0.1.0")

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


def _discover_mcp_config() -> dict[str, Any]:
    candidates = [
        Path.home() / ".gemini" / "config" / "mcp_config.json",
        Path.home() / ".gemini" / "antigravity" / "mcp_config.json",
    ]
    for path in candidates:
        if path.exists():
            try:
                content = json.loads(path.read_text(encoding="utf-8"))
                servers = list((content.get("mcpServers") or {}).keys())
                return {"path": str(path), "servers": servers}
            except Exception as exc:
                return {"path": str(path), "servers": [], "error": str(exc)}
    return {"path": None, "servers": []}


@app.get("/api/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "sdkInstalled": SDK_AVAILABLE,
        "apiKeyConfigured": bool(os.environ.get("GEMINI_API_KEY")),
        "mcp": _discover_mcp_config(),
    }


@app.get("/api/projects")
def get_projects() -> dict[str, Any]:
    return store.load_data()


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


@app.get("/api/mcp-config")
def get_mcp_config() -> dict[str, Any]:
    return _discover_mcp_config()


def _build_system_and_prompt(req: ChatStreamRequest) -> tuple[str, str]:
    history_lines = []
    for msg in req.history[-12:]:
        speaker = "User" if msg.role == "user" else "Assistant"
        history_lines.append(f"{speaker}: {msg.text}")
    history_block = "\n".join(history_lines)

    if req.mode == "project":
        data = store.load_data()
        proj = next((p for p in data["projects"] if p["id"] == req.projectId), None)
        workspace = proj["workspacePath"] if proj else str(Path.home())
        proj_title = proj["fullTitle"] if proj else (req.projectId or "Project")
        system_instructions = (
            f"You are Antigravity assisting the user inside project '{proj_title}' "
            f"(workspace: {workspace}). Use the prior conversation history to give concise, "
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
    # Persist user turn if inside a project thread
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
