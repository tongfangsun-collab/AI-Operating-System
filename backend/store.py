"""Persistent JSON store for projects, mounted skills, and honest Antigravity history mirror (P9)."""

from __future__ import annotations

import json
import time
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

from backend import history_sync

DATA_DIR = Path.home() / ".antigravity-ipad-os"
DATA_FILE = DATA_DIR / "data.json"

# Legacy fabricated thread IDs from early prototype v1-v4 that must NEVER be disguised as real history (P9)
_LEGACY_FAKE_THREAD_IDS = {"cloudflare", "voice-mac", "cloud-vm", "figma-preview", "met-museum"}


def _default_data() -> dict[str, Any]:
    return {
        "projects": [
            {
                "id": "tf-blog",
                "name": "TF-personal-blog",
                "fullTitle": "TF-personal-blog-online/",
                "workspacePath": str(Path.home() / "TF-personal-blog-online"),
                "cloudUrl": "https://antigravity.google",
                "subtitle": "Cloud Project • Personal blog & manga pipeline",
                "icon": "cloudBlog",
                "tint": "blogBlue",
                "mcps": ["github", "gdrive"],
                "skills": [
                    "design-principles",
                    "project-goals",
                    "empirical-research",
                    "manga-download",
                    "translation",
                    "web-app-development",
                ],
                "threads": [],
            },
            {
                "id": "tf-portfolio",
                "name": "tongfang.github.io",
                "fullTitle": "tongfangsun-collab/tongfangsun-collab.github.io",
                "workspacePath": str(Path.home() / "tongfangsun-collab.github.io"),
                "cloudUrl": "https://antigravity.google",
                "subtitle": "Cloud Project • UX portfolio & case studies",
                "icon": "portfolio",
                "tint": "portfolioViolet",
                "mcps": ["github", "figma"],
                "skills": [
                    "design-principles",
                    "project-goals",
                    "empirical-research",
                    "projectDlayout",
                    "figma-design-to-code",
                    "img2threejs",
                ],
                "threads": [],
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
        changed = False
        defaults_by_id = {p["id"]: p for p in _default_data()["projects"]}

        for proj in data.get("projects", []):
            pid = proj.get("id", "")
            default_proj = defaults_by_id.get(pid, {})
            if "skills" not in proj:
                proj["skills"] = list(default_proj.get("skills", []))
                changed = True
            if "cloudUrl" not in proj:
                proj["cloudUrl"] = default_proj.get("cloudUrl", "https://antigravity.google")
                changed = True

            # Purge unedited legacy fabricated threads so we never pass fake samples off as mirrored history (P9)
            cleaned_threads = []
            for t in proj.get("threads", []):
                if t.get("id") in _LEGACY_FAKE_THREAD_IDS and len(t.get("messages", [])) <= 2:
                    changed = True
                    continue
                if "source" not in t:
                    t["source"] = "local_os"
                    changed = True
                cleaned_threads.append(t)
            proj["threads"] = cleaned_threads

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


def load_projects_with_mirror() -> dict[str, Any]:
    """Return projects enriched with 100% verbatim mirrored Antigravity threads (read-only overlay)."""
    data = load_data()
    projects_out = json.loads(json.dumps(data.get("projects", [])))
    sync_result = history_sync.sync_local_antigravity_history(projects_out)
    by_project = sync_result.get("byProject", {})

    # Merge mirrored threads into matching projects without overwriting local follow-ups
    for proj in projects_out:
        pid = proj["id"]
        local_threads = proj.get("threads", [])
        local_by_id = {t["id"]: t for t in local_threads}
        merged: list[dict[str, Any]] = []
        seen_ids: set[str] = set()

        for m_thread in by_project.get(pid, []):
            tid = m_thread["id"]
            seen_ids.add(tid)
            if tid in local_by_id:
                # Keep mirrored messages + any follow-ups the user appended from iPad OS
                extra = local_by_id[tid].get("localFollowups", [])
                if extra:
                    m_thread = dict(m_thread)
                    m_thread["messages"] = list(m_thread["messages"]) + list(extra)
                    m_thread["messageCount"] = len(m_thread["messages"])
                    m_thread["preview"] = m_thread["messages"][-1]["text"][:96]
                    m_thread["time"] = local_by_id[tid].get("time", m_thread["time"])
            merged.append(m_thread)

        for lt in local_threads:
            if lt["id"] not in seen_ids and not lt.get("isMirrorOverlayOnly"):
                merged.append(lt)

        proj["threads"] = merged
        proj["mirroredThreadCount"] = sum(1 for t in merged if t.get("source") == "antigravity_mirror")

    # If local Antigravity transcripts exist that don't belong to tf-blog or tf-portfolio, expose them honestly
    unmatched = by_project.get("local-antigravity", [])
    if unmatched:
        existing_local = next((p for p in projects_out if p["id"] == "local-antigravity"), None)
        if existing_local:
            existing_local["threads"] = unmatched + [
                t for t in existing_local.get("threads", []) if t.get("source") != "antigravity_mirror"
            ]
            existing_local["mirroredThreadCount"] = len(unmatched)
        else:
            projects_out.append({
                "id": "local-antigravity",
                "name": "Local Antigravity",
                "fullTitle": "Local Antigravity Conversations (~/.gemini)",
                "workspacePath": str(Path.home() / ".gemini"),
                "cloudUrl": "https://antigravity.google",
                "subtitle": "Auto-Mirrored Local Antigravity Transcripts",
                "icon": "cloudBlog",
                "tint": "githubSlate",
                "mcps": ["github"],
                "skills": ["design-principles", "project-goals", "empirical-research"],
                "threads": unmatched,
                "mirroredThreadCount": len(unmatched),
                "isAutoDiscovered": True,
            })

    return {
        "projects": projects_out,
        "sync": {
            "mirroredCount": sync_result["mirroredCount"],
            "scannedRoots": sync_result["scannedRoots"],
            "extraRoots": sync_result["extraRoots"],
            "agyCliDetected": sync_result["agyCliDetected"],
            "agyListedCount": sync_result["agyListedCount"],
            "lastSyncedAt": sync_result["lastSyncedAt"],
        },
    }


def append_message(project_id: str, thread_id: str, role: str, text: str) -> None:
    data = load_data()
    for proj in data.get("projects", []):
        if proj["id"] == project_id:
            for thread in proj.get("threads", []):
                if thread["id"] == thread_id:
                    if thread.get("isMirrorOverlayOnly"):
                        thread.setdefault("localFollowups", []).append({"role": role, "text": text})
                    else:
                        thread.setdefault("messages", []).append({"role": role, "text": text})
                    thread["preview"] = text[:96]
                    thread["time"] = "Now"
                    save_data(data)
                    return
            # Follow-up on a read-only mirrored thread: store only the overlay delta so we never mutate ~/.gemini
            if thread_id.startswith("mirror-"):
                proj.setdefault("threads", []).append({
                    "id": thread_id,
                    "isMirrorOverlayOnly": True,
                    "source": "antigravity_mirror",
                    "time": "Now",
                    "preview": text[:96],
                    "localFollowups": [{"role": role, "text": text}],
                })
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
                "updatedAt": datetime.now(timezone.utc).isoformat(),
                "preview": "Start typing or use Voice to ask Antigravity...",
                "source": "local_os",
                "messages": [],
            }
            proj.setdefault("threads", []).insert(0, thread)
            save_data(data)
            return thread
    return None


def import_thread(project_id: str, raw_text: str, fmt: str = "auto", title: str | None = None) -> dict[str, Any] | None:
    parsed = history_sync.parse_imported_history(raw_text, fmt=fmt, title=title)
    if not parsed:
        return None
    data = load_data()
    for proj in data.get("projects", []):
        if proj["id"] == project_id:
            proj.setdefault("threads", []).insert(0, parsed)
            save_data(data)
            return parsed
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
        "cloudUrl": "https://antigravity.google",
        "subtitle": f"Local Project • {workspace_path}",
        "icon": "cloudBlog",
        "tint": tint,
        "mcps": ["github"],
        "skills": ["design-principles", "project-goals", "empirical-research"],
        "threads": [],
    }
    data["projects"].append(project)
    save_data(data)
    return project
