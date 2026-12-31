#!/usr/bin/env python3
"""Zero-dependency cross-agent discovery script for the ai-operating-system skill.

Safely (read-only) inspects the user's machine across Antigravity, Claude Code,
Codex, and Cursor to build a personalized blueprint of:
  - Installed Agent Skills (SKILL.md files)
  - Local Projects / Git Repositories
  - MCP / Tool Configurations
  - Installed macOS Desktop Apps
  - Read-only local chat history directories

Usage:
  python3 discover_user_world.py --pretty
  python3 discover_user_world.py --workspace /path/to/repo --pretty
"""

from __future__ import annotations

import argparse
import json
import os
import platform
import re
import shutil
from pathlib import Path
from typing import Any


def _parse_skill_md(skill_md: Path, ecosystem: str) -> dict[str, Any]:
    name = skill_md.parent.name
    desc = ""
    try:
        text = skill_md.read_text(encoding="utf-8", errors="replace")
        fm = re.match(r"^---\s*\n(.*?)\n---", text, re.S)
        if fm:
            for line in fm.group(1).splitlines():
                if line.startswith("name:"):
                    name = line.split(":", 1)[1].strip().strip("'\"") or name
                elif line.startswith("description:"):
                    desc = line.split(":", 1)[1].strip().strip("'\"")
        if not desc:
            for line in text.splitlines():
                s = line.strip()
                if s and not s.startswith("#") and s != "---":
                    desc = s[:180]
                    break
    except Exception:
        desc = "Local AI helper skill"

    return {
        "name": name,
        "description": desc,
        "folder": _infer_folder(name, desc),
        "ecosystem": ecosystem,
        "path": str(skill_md),
    }


def _infer_folder(name: str, desc: str) -> str:
    text = f"{name} {desc}".lower()
    if any(k in text for k in ("principle", "goal", "research", "growth", "prd", "spec", "strategy", "plan")):
        return "Strategy"
    if any(k in text for k in ("manga", "translat", "blog", "write", "content", "doc", "copy")):
        return "Content"
    if any(k in text for k in ("3d", "three", "shader", "motion", "video", "animation")):
        return "3D & Motion"
    if any(k in text for k in ("figma", "design", "ui", "web", "css", "swiftui", "layout", "frontend")):
        return "Design"
    return "Ops"


def discover_skills(workspace: Path | None = None) -> list[dict[str, Any]]:
    home = Path.home()
    roots = [
        (home / ".gemini" / "skills", "antigravity"),
        (home / ".gemini" / "config" / "skills", "antigravity"),
        (home / ".gemini" / "antigravity" / "skills", "antigravity"),
        (home / ".claude" / "skills", "claude-code"),
        (home / ".codex" / "skills", "codex"),
        (home / ".agents" / "skills", "shared-agents"),
    ]
    if workspace:
        roots.extend([
            (workspace / ".agents" / "skills", "workspace"),
            (workspace / ".claude" / "skills", "workspace"),
            (workspace / "skills", "workspace"),
        ])

    found: dict[str, dict[str, Any]] = {}
    for root, eco in roots:
        if not root.exists() or not root.is_dir():
            continue
        try:
            for child in root.iterdir():
                if child.is_dir():
                    md = child / "SKILL.md"
                    if md.exists():
                        item = _parse_skill_md(md, eco)
                        found[item["name"]] = item
        except Exception:
            continue

    return sorted(found.values(), key=lambda x: (x["folder"], x["name"]))


def discover_projects(workspace: Path | None = None) -> list[dict[str, Any]]:
    home = Path.home()
    projects: dict[str, dict[str, Any]] = {}

    # 1. Active workspace if provided
    if workspace and workspace.exists():
        projects[str(workspace.resolve())] = {
            "name": workspace.name,
            "path": str(workspace.resolve()),
            "source": "active_workspace",
        }

    # 2. Antigravity project configs
    ag_proj = home / ".gemini" / "config" / "projects"
    if ag_proj.exists():
        for f in sorted(ag_proj.glob("*.json"))[:20]:
            try:
                data = json.loads(f.read_text(encoding="utf-8"))
                name = data.get("name") or f.stem
                folders = data.get("folders") or []
                p = str(folders[0]) if folders else str(f)
                projects[p] = {"name": name, "path": p, "source": "antigravity"}
            except Exception:
                continue

    # 3. Common local developer directories (bounded depth 1, max 12 git repos)
    for base in (home / "Projects", home / "code", home / "Code", home / "Developer", home / "GitHub", home):
        if not base.exists() or not base.is_dir():
            continue
        try:
            for entry in sorted(base.iterdir()):
                if len(projects) >= 12:
                    break
                if entry.is_dir() and not entry.name.startswith(".") and (entry / ".git").exists():
                    resolved = str(entry.resolve())
                    projects.setdefault(resolved, {
                        "name": entry.name,
                        "path": resolved,
                        "source": "local_git",
                    })
        except Exception:
            continue

    return list(projects.values())


def discover_mcp_and_clis() -> dict[str, Any]:
    home = Path.home()
    mcp_servers: set[str] = set()

    json_candidates = [
        home / ".gemini" / "config" / "mcp_config.json",
        home / ".gemini" / "antigravity" / "mcp_config.json",
        home / ".claude.json",
        home / ".claude" / "settings.json",
        home / ".cursor" / "mcp.json",
    ]
    for path in json_candidates:
        if path.exists():
            try:
                data = json.loads(path.read_text(encoding="utf-8"))
                for key in (data.get("mcpServers") or {}).keys():
                    mcp_servers.add(str(key))
            except Exception:
                continue

    detected_agents = {
        "antigravity_cli": bool(shutil.which("agy")),
        "claude_code_cli": bool(shutil.which("claude")),
        "codex_cli": bool(shutil.which("codex")),
        "gemini_api_key_set": bool(os.environ.get("GEMINI_API_KEY")),
        "anthropic_api_key_set": bool(os.environ.get("ANTHROPIC_API_KEY")),
        "openai_api_key_set": bool(os.environ.get("OPENAI_API_KEY")),
    }

    return {
        "mcpServers": sorted(mcp_servers),
        "detectedAgents": detected_agents,
    }


def discover_history_stores() -> list[dict[str, Any]]:
    home = Path.home()
    candidates = [
        ("antigravity_brain", home / ".gemini" / "antigravity" / "brain"),
        ("antigravity_jetski", home / ".gemini" / "jetski" / "brain"),
        ("claude_code_projects", home / ".claude" / "projects"),
        ("codex_sessions", home / ".codex" / "sessions"),
        ("antigravity_mac_app", home / "Library" / "Application Support" / "Antigravity"),
    ]
    stores = []
    for label, path in candidates:
        if path.exists():
            stores.append({"ecosystem": label, "path": str(path), "readOnly": True})
    return stores


def discover_mac_apps() -> list[str]:
    if platform.system() != "Darwin":
        return []
    found: set[str] = set()
    for d in (Path("/Applications"), Path.home() / "Applications"):
        if not d.exists():
            continue
        try:
            for item in d.iterdir():
                if item.name.endswith(".app"):
                    found.add(item.name[:-4])
        except Exception:
            continue
    return sorted(found)


def main() -> None:
    parser = argparse.ArgumentParser(description="Discover user's local AI world for AI Operating System")
    parser.add_argument("--workspace", type=str, default=None, help="Optional current workspace path")
    parser.add_argument("--pretty", action="store_true", help="Pretty-print JSON output")
    args = parser.parse_args()

    ws = Path(args.workspace).expanduser() if args.workspace else Path.cwd()
    payload = {
        "platform": platform.system(),
        "arch": platform.machine(),
        "projects": discover_projects(ws),
        "skills": discover_skills(ws),
        "tools": discover_mcp_and_clis(),
        "historyStores": discover_history_stores(),
        "installedMacApps": discover_mac_apps(),
    }
    print(json.dumps(payload, indent=2 if args.pretty else None, ensure_ascii=False))


if __name__ == "__main__":
    main()
