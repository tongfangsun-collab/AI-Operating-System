"""Persistent JSON store for projects, chat history threads, and MCP chat logs."""

from __future__ import annotations

import json
import time
from pathlib import Path
from typing import Any

DATA_DIR = Path.home() / ".antigravity-ipad-os"
DATA_FILE = DATA_DIR / "data.json"


def _default_data() -> dict[str, Any]:
    return {
        "projects": [
            {
                "id": "tf-blog",
                "name": "TF-personal-blog",
                "fullTitle": "TF-personal-blog-online/",
                "workspacePath": str(Path.home() / "TF-personal-blog-online"),
                "subtitle": "Cloud Project • Personal blog",
                "icon": "cloudBlog",
                "tint": "blogBlue",
                "mcps": ["github", "gdrive"],
                "skills": ["design-principles", "project-goals", "empirical-research", "manga-download", "translation", "web-app-development"],
                "threads": [
                    {
                        "id": "cloudflare",
                        "title": "Configure multiple Cloudflare tunnels & domains",
                        "time": "3d",
                        "preview": "Ingress rules for blog.domain.com...",
                        "messages": [
                            {
                                "role": "user",
                                "text": "Configure multiple Cloudflare routes for TF-personal-blog-online.",
                            },
                            {
                                "role": "agent",
                                "text": (
                                    "Use one `cloudflared` tunnel with multiple `ingress` hostnames in `config.yml`, "
                                    "followed by a catch-all `http_status:404` rule.\n\n"
                                    "Ask a follow-up question below to continue this thread with the Antigravity SDK."
                                ),
                            },
                        ],
                    },
                    {
                        "id": "voice-mac",
                        "title": "Voice Controlled Macbook workflow",
                        "time": "4d",
                        "preview": "Whisper + Shortcuts trigger...",
                        "messages": [
                            {
                                "role": "user",
                                "text": "Build a voice-controlled MacBook workflow for my blog drafts.",
                            },
                            {
                                "role": "agent",
                                "text": "Pair local Whisper transcription with a menu-bar listener dispatching Shortcuts or `agy` CLI commands.",
                            },
                        ],
                    },
                    {
                        "id": "cloud-vm",
                        "title": "Cloud Windows VM for Gaming setup",
                        "time": "8d",
                        "preview": "GPU VM + Moonlight streaming...",
                        "messages": [
                            {
                                "role": "user",
                                "text": "Compare GPU cloud VMs for low-latency Windows gaming.",
                            },
                            {
                                "role": "agent",
                                "text": "Pair a T4/L4 GPU VM in the closest region with Sunshine + Moonlight over Tailscale and an idle auto-shutdown script.",
                            },
                        ],
                    },
                ],
            },
            {
                "id": "tf-portfolio",
                "name": "tongfang.github.io",
                "fullTitle": "tongfangsun-collab/tongfangsun-collab.github.io",
                "workspacePath": str(Path.home() / "tongfangsun-collab.github.io"),
                "subtitle": "Cloud Project • UX portfolio and blog",
                "icon": "portfolio",
                "tint": "portfolioViolet",
                "mcps": ["github", "figma"],
                "skills": ["design-principles", "project-goals", "empirical-research", "projectDlayout", "figma-design-to-code", "img2threejs"],
                "threads": [
                    {
                        "id": "figma-preview",
                        "title": "Figma Preview in Antigravity",
                        "time": "6d",
                        "preview": "Inspecting portfolio frames...",
                        "messages": [
                            {
                                "role": "user",
                                "text": "Preview my Figma portfolio layout inside Antigravity.",
                            },
                            {
                                "role": "agent",
                                "text": "Synced your hero section, 2-column metadata grid, and case-study cards via Figma MCP.",
                            },
                        ],
                    },
                    {
                        "id": "met-museum",
                        "title": "Metropolitan Museum Art case study",
                        "time": "2mo",
                        "preview": "Refined Met Museum UX showcase...",
                        "messages": [
                            {
                                "role": "user",
                                "text": "Structure the Metropolitan Museum Art case study.",
                            },
                            {
                                "role": "agent",
                                "text": "Formatted with pill badges, 2-column metadata, and numbered UI walkthrough cards.",
                            },
                        ],
                    },
                ],
            },
        ]
    }


def load_data() -> dict[str, Any]:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    if not DATA_FILE.exists():
        data = _default_data()
        save_data(data)
        return data
    try:
        data = json.loads(DATA_FILE.read_text(encoding="utf-8"))
        # Backward-compatible backfill for existing data.json files (G3 guardrail)
        changed = False
        defaults_by_id = {p["id"]: p.get("skills", []) for p in _default_data()["projects"]}
        for proj in data.get("projects", []):
            if "skills" not in proj:
                proj["skills"] = list(defaults_by_id.get(proj.get("id", ""), []))
                changed = True
        if changed:
            save_data(data)
        return data
    except Exception:
        data = _default_data()
        save_data(data)
        return data


def save_data(data: dict[str, Any]) -> None:
    DATA_DIR.mkdir(parents=True, exist_ok=True)
    DATA_FILE.write_text(json.dumps(data, indent=2, ensure_ascii=False), encoding="utf-8")


def append_message(project_id: str, thread_id: str, role: str, text: str) -> None:
    data = load_data()
    for proj in data.get("projects", []):
        if proj["id"] == project_id:
            for thread in proj.get("threads", []):
                if thread["id"] == thread_id:
                    thread["messages"].append({"role": role, "text": text})
                    thread["preview"] = text[:80]
                    thread["time"] = "Now"
                    save_data(data)
                    return


def create_thread(project_id: str, title: str | None = None) -> dict[str, Any] | None:
    data = load_data()
    for proj in data.get("projects", []):
        if proj["id"] == project_id:
            thread_id = f"thread-{int(time.time() * 1000)}"
            thread = {
                "id": thread_id,
                "title": title or f"New Q&A in {proj['name']}",
                "time": "Now",
                "preview": "Start asking questions...",
                "messages": [
                    {
                        "role": "agent",
                        "text": f"Started a fresh conversation in {proj['fullTitle']}.",
                    }
                ],
            }
            proj["threads"].insert(0, thread)
            save_data(data)
            return thread
    return None


def toggle_project_skill(project_id: str, skill_name: str, enabled: bool) -> list[str] | None:
    data = load_data()
    for proj in data.get("projects", []):
        if proj["id"] == project_id:
            skills = list(proj.get("skills", []))
            if enabled and skill_name not in skills:
                skills.append(skill_name)
            elif not enabled and skill_name in skills:
                skills.remove(skill_name)
            proj["skills"] = skills
            save_data(data)
            return skills
    return None


def add_project(name: str, workspace_path: str, tint: str = "blogBlue") -> dict[str, Any]:
    data = load_data()
    proj_id = f"proj-{int(time.time() * 1000)}"
    project = {
        "id": proj_id,
        "name": name,
        "fullTitle": name,
        "workspacePath": workspace_path,
        "subtitle": f"Local Project • {workspace_path}",
        "icon": "cloudBlog",
        "tint": tint,
        "mcps": ["github"],
        "threads": [
            {
                "id": f"thread-{int(time.time() * 1000)}",
                "title": f"Welcome to {name}",
                "time": "Now",
                "preview": "Ask anything about this workspace...",
                "messages": [
                    {
                        "role": "agent",
                        "text": f"Workspace `{workspace_path}` is ready. Ask me anything about this project!",
                    }
                ],
            }
        ],
    }
    data["projects"].append(project)
    save_data(data)
    return project
