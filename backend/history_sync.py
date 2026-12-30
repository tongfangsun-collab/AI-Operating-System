"""Read-only 1:1 mirror for local Antigravity conversation history (P9 + G5).

Scans real Antigravity storage locations on macOS/Linux without ever modifying
or locking native Antigravity databases:
  - ~/.gemini/antigravity/brain/<conv_id>/.system_generated/logs/transcript*.jsonl
  - ~/.gemini/jetski/brain/**/<conv_id>/.system_generated/logs/transcript*.jsonl
  - ~/.gemini/config/projects/*.json
  - ~/.gemini/antigravity-cli/cache/last_conversations.json
  - ~/Library/Application Support/Antigravity (macOS desktop app storage)
  - Optional read-only `agy conversations list --limit 0` metadata lookup
  - User-configured extra scan roots in ~/.antigravity-ipad-os/sync_config.json
"""

from __future__ import annotations

import json
import re
import shutil
import sqlite3
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Any

SYNC_CONFIG_FILE = Path.home() / ".antigravity-ipad-os" / "sync_config.json"

_USER_REQ_RE = re.compile(r"<USER_REQUEST>\s*(.*?)\s*</USER_REQUEST>", re.S)
_META_BLOCK_RE = re.compile(r"<ADDITIONAL_METADATA>.*?</ADDITIONAL_METADATA>", re.S)
_LIVE_CTX_RE = re.compile(r"\[Current User Request\]\s*", re.S)


def load_sync_config() -> dict[str, Any]:
    if SYNC_CONFIG_FILE.exists():
        try:
            data = json.loads(SYNC_CONFIG_FILE.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                return {"extraRoots": list(data.get("extraRoots") or [])}
        except Exception:
            pass
    return {"extraRoots": []}


def add_sync_root(path_str: str) -> dict[str, Any]:
    cfg = load_sync_config()
    normalized = str(Path(path_str).expanduser())
    if normalized and normalized not in cfg["extraRoots"]:
        cfg["extraRoots"].append(normalized)
    SYNC_CONFIG_FILE.parent.mkdir(parents=True, exist_ok=True)
    SYNC_CONFIG_FILE.write_text(json.dumps(cfg, indent=2), encoding="utf-8")
    return cfg


def _format_relative_time(iso_str: str | None) -> str:
    if not iso_str:
        return "Synced"
    try:
        dt = datetime.fromisoformat(iso_str.replace("Z", "+00:00"))
        if dt.tzinfo is None:
            dt = dt.replace(tzinfo=timezone.utc)
        now = datetime.now(timezone.utc)
        delta = max(0.0, (now - dt).total_seconds())
        if delta < 60:
            return "Just now"
        if delta < 3600:
            return f"{int(delta // 60)}m"
        if delta < 86400:
            return f"{int(delta // 3600)}h"
        if delta < 86400 * 30:
            return f"{int(delta // 86400)}d"
        return dt.strftime("%b %d")
    except Exception:
        return "Synced"


def _clean_user_content(raw: str) -> str:
    text = raw or ""
    m = _USER_REQ_RE.search(text)
    if m:
        text = m.group(1)
    else:
        text = _META_BLOCK_RE.sub("", text)
    text = text.strip()
    if "[Current User Request]" in text:
        parts = _LIVE_CTX_RE.split(text, maxsplit=1)
        if len(parts) == 2 and parts[1].strip():
            text = parts[1].strip()
    return text


def _derive_title(messages: list[dict[str, Any]], fallback_id: str) -> str:
    for msg in messages:
        if msg.get("role") == "user" and msg.get("text"):
            first_line = msg["text"].strip().splitlines()[0].strip()
            if first_line:
                return first_line[:72] + ("..." if len(first_line) > 72 else "")
    return f"Conversation {fallback_id[:8]}"


def parse_transcript_jsonl_text(
    raw_text: str,
    conv_id: str,
    source_path: str | None = None,
    title_override: str | None = None,
    source_kind: str = "antigravity_mirror",
) -> dict[str, Any] | None:
    """Parse Antigravity transcript.jsonl / transcript_full.jsonl verbatim."""
    messages: list[dict[str, Any]] = []
    first_ts: str | None = None
    last_ts: str | None = None
    raw_searchable: list[str] = []

    for line in raw_text.splitlines():
        line = line.strip()
        if not line:
            continue
        try:
            rec = json.loads(line)
        except Exception:
            continue
        if not isinstance(rec, dict):
            continue

        ts = rec.get("created_at") or rec.get("timestamp")
        if ts:
            if not first_ts:
                first_ts = str(ts)
            last_ts = str(ts)

        rec_type = str(rec.get("type") or "").upper()
        rec_source = str(rec.get("source") or "").upper()
        content = rec.get("content")
        if not isinstance(content, str) or not content.strip():
            continue

        if rec_type == "USER_INPUT" or rec_source == "USER_EXPLICIT" or rec.get("role") == "user":
            raw_searchable.append(content)
            cleaned = _clean_user_content(content)
            if cleaned:
                messages.append({
                    "role": "user",
                    "text": cleaned,
                    "timestamp": str(ts) if ts else None,
                })
        elif rec_type in ("PLANNER_RESPONSE", "ASSISTANT_RESPONSE", "FINAL_RESPONSE") or rec_source == "MODEL" or rec.get("role") in ("agent", "assistant", "model"):
            text = content.strip()
            if text:
                raw_searchable.append(text)
                messages.append({
                    "role": "agent",
                    "text": text,
                    "timestamp": str(ts) if ts else None,
                    "model": rec.get("model"),
                })

    if not messages:
        return None

    title = (title_override or "").strip() or _derive_title(messages, conv_id)
    preview = messages[-1]["text"].replace("\n", " ")[:96]
    return {
        "id": f"mirror-{conv_id}" if source_kind == "antigravity_mirror" else conv_id,
        "conversationId": conv_id,
        "title": title,
        "time": _format_relative_time(last_ts or first_ts),
        "updatedAt": last_ts or first_ts or "",
        "preview": preview,
        "source": source_kind,
        "sourcePath": source_path,
        "messageCount": len(messages),
        "messages": messages,
        "_searchable": "\n".join(raw_searchable)[:8000],
    }


def parse_imported_history(raw_text: str, fmt: str = "auto", title: str | None = None) -> dict[str, Any] | None:
    """Parse user-imported JSONL, JSON, or Markdown transcripts verbatim (P9)."""
    text = (raw_text or "").strip()
    if not text:
        return None

    conv_id = f"import-{int(datetime.now(timezone.utc).timestamp() * 1000)}"

    # 1. Try JSON array / object
    if fmt in ("auto", "json") and (text.startswith("[") or text.startswith("{")):
        try:
            obj = json.loads(text)
            if isinstance(obj, dict) and isinstance(obj.get("messages"), list):
                msgs = [
                    {
                        "role": "user" if str(m.get("role", "")).lower() == "user" else "agent",
                        "text": str(m.get("text") or m.get("content") or "").strip(),
                        "timestamp": m.get("timestamp"),
                    }
                    for m in obj["messages"]
                    if str(m.get("text") or m.get("content") or "").strip()
                ]
                if msgs:
                    t = (title or obj.get("title") or _derive_title(msgs, conv_id)).strip()
                    return {
                        "id": conv_id,
                        "conversationId": obj.get("id") or conv_id,
                        "title": t,
                        "time": obj.get("time") or "Imported",
                        "updatedAt": datetime.now(timezone.utc).isoformat(),
                        "preview": msgs[-1]["text"][:96],
                        "source": "imported",
                        "messageCount": len(msgs),
                        "messages": msgs,
                    }
            if isinstance(obj, list):
                msgs = [
                    {
                        "role": "user" if str(m.get("role", "")).lower() == "user" else "agent",
                        "text": str(m.get("text") or m.get("content") or "").strip(),
                        "timestamp": m.get("timestamp"),
                    }
                    for m in obj
                    if isinstance(m, dict) and str(m.get("text") or m.get("content") or "").strip()
                ]
                if msgs:
                    t = (title or _derive_title(msgs, conv_id)).strip()
                    return {
                        "id": conv_id,
                        "conversationId": conv_id,
                        "title": t,
                        "time": "Imported",
                        "updatedAt": datetime.now(timezone.utc).isoformat(),
                        "preview": msgs[-1]["text"][:96],
                        "source": "imported",
                        "messageCount": len(msgs),
                        "messages": msgs,
                    }
        except Exception:
            pass

    # 2. Try Antigravity transcript.jsonl
    if fmt in ("auto", "jsonl"):
        parsed = parse_transcript_jsonl_text(
            text, conv_id=conv_id, title_override=title, source_kind="imported"
        )
        if parsed:
            parsed.pop("_searchable", None)
            return parsed

    # 3. Parse Markdown / plain transcript ("User:" / "Assistant:" or "## User")
    msgs: list[dict[str, Any]] = []
    cur_role: str | None = None
    cur_buf: list[str] = []
    marker_re = re.compile(r"^(?:#{1,4}\s*)?(user|you|human|assistant|agent|antigravity|model)\s*:?\s*(.*)$", re.I)

    for line in text.splitlines():
        m = marker_re.match(line.strip())
        if m:
            if cur_role and cur_buf:
                body = "\n".join(cur_buf).strip()
                if body:
                    msgs.append({"role": cur_role, "text": body})
            who = m.group(1).lower()
            cur_role = "user" if who in ("user", "you", "human") else "agent"
            cur_buf = [m.group(2)] if m.group(2).strip() else []
        else:
            if cur_role is None:
                cur_role = "user"
            cur_buf.append(line)

    if cur_role and cur_buf:
        body = "\n".join(cur_buf).strip()
        if body:
            msgs.append({"role": cur_role, "text": body})

    if not msgs:
        return None

    t = (title or _derive_title(msgs, conv_id)).strip()
    return {
        "id": conv_id,
        "conversationId": conv_id,
        "title": t,
        "time": "Imported",
        "updatedAt": datetime.now(timezone.utc).isoformat(),
        "preview": msgs[-1]["text"].replace("\n", " ")[:96],
        "source": "imported",
        "messageCount": len(msgs),
        "messages": msgs,
    }


def _read_agy_cli_titles() -> tuple[bool, dict[str, dict[str, str]]]:
    """Optional read-only lookup via `agy conversations list --limit 0`."""
    agy_bin = shutil.which("agy")
    if not agy_bin:
        return False, {}
    meta: dict[str, dict[str, str]] = {}
    try:
        proc = subprocess.run(
            [agy_bin, "conversations", "list", "--limit", "0"],
            capture_output=True,
            text=True,
            timeout=3,
            check=False,
        )
        if proc.returncode != 0:
            return True, {}
        # Format: ID SIZE MODIFIED STATUS TITLE
        row_re = re.compile(
            r"^([0-9a-f-]{8,})\s+\S+\s+\S+\s+(\d{4}-\d{2}-\d{2}\s+\d{2}:\d{2})\s+(active|idle)\s+(.*)$",
            re.I,
        )
        for line in proc.stdout.splitlines():
            m = row_re.match(line.strip())
            if m:
                cid, modified, status, title = m.groups()
                meta[cid] = {
                    "title": "" if title.strip() == "(untitled)" else title.strip(),
                    "modified": modified,
                    "status": status,
                }
    except Exception:
        return True, {}
    return True, meta


def _read_workspace_cache() -> dict[str, str]:
    """Read ~/.gemini/antigravity-cli/cache/last_conversations.json (conv_id -> workspace)."""
    cache_file = Path.home() / ".gemini" / "antigravity-cli" / "cache" / "last_conversations.json"
    conv_to_ws: dict[str, str] = {}
    if not cache_file.exists():
        return conv_to_ws
    try:
        mapping = json.loads(cache_file.read_text(encoding="utf-8"))
        if isinstance(mapping, dict):
            for ws_path, conv_id in mapping.items():
                if isinstance(conv_id, str):
                    conv_to_ws[conv_id] = str(ws_path)
    except Exception:
        pass
    return conv_to_ws


def _read_config_projects() -> list[dict[str, Any]]:
    """Read ~/.gemini/config/projects/*.json if present on the user's Mac."""
    proj_dir = Path.home() / ".gemini" / "config" / "projects"
    found: list[dict[str, Any]] = []
    if not proj_dir.exists() or not proj_dir.is_dir():
        return found
    for f in sorted(proj_dir.glob("*.json")):
        try:
            data = json.loads(f.read_text(encoding="utf-8"))
            if isinstance(data, dict):
                data.setdefault("id", f.stem)
                found.append(data)
        except Exception:
            continue
    return found


def _scan_sqlite_readonly(db_path: Path) -> list[dict[str, Any]]:
    """Best-effort read-only inspection of SQLite conversation DBs without ever locking."""
    results: list[dict[str, Any]] = []
    try:
        conn = sqlite3.connect(f"file:{db_path}?mode=ro", uri=True, timeout=0.8)
        cur = conn.cursor()
        tables = {
            r[0]
            for r in cur.execute("SELECT name FROM sqlite_master WHERE type='table'").fetchall()
        }
        # Generic check for message/step tables with role/content columns
        for tbl in ("messages", "steps", "conversation_messages", "chat_messages"):
            if tbl not in tables:
                continue
            cols = [r[1] for r in cur.execute(f"PRAGMA table_info({tbl})").fetchall()]
            text_col = next((c for c in ("content", "text", "body", "message") if c in cols), None)
            role_col = next((c for c in ("role", "source", "type", "sender") if c in cols), None)
            if not text_col:
                continue
            cid_col = next((c for c in ("conversation_id", "thread_id", "session_id") if c in cols), None)
            ts_col = next((c for c in ("created_at", "timestamp", "updated_at") if c in cols), None)
            select_cols = [c for c in (cid_col, role_col, text_col, ts_col) if c]
            rows = cur.execute(f"SELECT {', '.join(select_cols)} FROM {tbl} LIMIT 500").fetchall()
            grouped: dict[str, list[dict[str, Any]]] = {}
            for row in rows:
                row_map = dict(zip(select_cols, row))
                cid = str(row_map.get(cid_col) or db_path.stem)
                body = str(row_map.get(text_col) or "").strip()
                if not body:
                    continue
                raw_role = str(row_map.get(role_col) or "").lower()
                role = "user" if any(k in raw_role for k in ("user", "human")) else "agent"
                grouped.setdefault(cid, []).append({
                    "role": role,
                    "text": _clean_user_content(body) if role == "user" else body,
                    "timestamp": str(row_map.get(ts_col)) if ts_col and row_map.get(ts_col) else None,
                })
            for cid, msgs in grouped.items():
                if not msgs:
                    continue
                results.append({
                    "id": f"mirror-{cid}",
                    "conversationId": cid,
                    "title": _derive_title(msgs, cid),
                    "time": _format_relative_time(msgs[-1].get("timestamp")),
                    "updatedAt": msgs[-1].get("timestamp") or "",
                    "preview": msgs[-1]["text"].replace("\n", " ")[:96],
                    "source": "antigravity_mirror",
                    "sourcePath": str(db_path),
                    "messageCount": len(msgs),
                    "messages": msgs,
                    "_searchable": "\n".join(m["text"] for m in msgs)[:8000],
                })
        conn.close()
    except Exception:
        return []
    return results


def _find_transcript_files(root: Path, max_depth: int = 6) -> list[Path]:
    """Bounded-depth scan for transcript_full.jsonl / transcript.jsonl."""
    found_by_dir: dict[Path, Path] = {}
    if not root.exists() or not root.is_dir():
        return []

    def _walk(curr: Path, depth: int) -> None:
        if depth > max_depth:
            return
        try:
            for entry in curr.iterdir():
                if entry.is_symlink():
                    continue
                if entry.is_file() and entry.name in ("transcript_full.jsonl", "transcript.jsonl"):
                    prev = found_by_dir.get(curr)
                    if prev is None or entry.name == "transcript_full.jsonl":
                        found_by_dir[curr] = entry
                elif entry.is_dir() and entry.name not in ("chunks", "node_modules", ".git", "mcp"):
                    _walk(entry, depth + 1)
        except Exception:
            return

    _walk(root, 0)
    return list(found_by_dir.values())


def _assign_project_id(thread: dict[str, Any], conv_to_ws: dict[str, str], projects: list[dict[str, Any]]) -> str:
    cid = thread.get("conversationId", "")
    ws = conv_to_ws.get(cid, "").lower()
    haystack = f"{ws}\n{thread.get('title', '')}\n{thread.get('_searchable', '')}".lower()

    # Check explicit project workspace matches first
    for proj in projects:
        pid = proj.get("id", "")
        p_ws = str(proj.get("workspacePath") or "").lower()
        p_name = str(proj.get("name") or "").lower()
        p_full = str(proj.get("fullTitle") or "").lower().rstrip("/")
        if p_ws and p_ws in ws:
            return pid
        if p_full and p_full in haystack:
            return pid
        if p_name and len(p_name) > 4 and p_name in haystack:
            return pid

    # Domain heuristics for the user's two main repos
    if any(k in haystack for k in ("tf-personal-blog", "manga-download", "cloudflare", "voice controlled macbook")):
        return "tf-blog"
    if any(k in haystack for k in ("tongfang.github.io", "tongfangsun-collab.github.io", "projectdlayout", "metropolitan museum")):
        return "tf-portfolio"

    return "local-antigravity"


def sync_local_antigravity_history(projects: list[dict[str, Any]] | None = None) -> dict[str, Any]:
    """Scan local Antigravity transcript/DB stores and return verbatim mirrored threads."""
    cfg = load_sync_config()
    candidate_roots = [
        Path.home() / ".gemini" / "antigravity" / "brain",
        Path.home() / ".gemini" / "jetski" / "brain",
        Path.home() / ".gemini" / "antigravity" / "conversations",
        Path.home() / "Library" / "Application Support" / "Antigravity",
    ] + [Path(p).expanduser() for p in cfg.get("extraRoots", [])]

    scanned_roots: list[str] = []
    agy_available, agy_meta = _read_agy_cli_titles()
    conv_to_ws = _read_workspace_cache()
    config_projects = _read_config_projects()

    threads_by_conv: dict[str, dict[str, Any]] = {}

    for root in candidate_roots:
        if not root.exists():
            continue
        scanned_roots.append(str(root))

        # 1. JSONL transcripts
        for tf in _find_transcript_files(root):
            # Derive conversation ID from ancestor directory (<conv_id>/.system_generated/logs/transcript.jsonl)
            conv_id = tf.parent.name
            if tf.parent.name == "logs" and tf.parent.parent.name == ".system_generated":
                conv_id = tf.parent.parent.parent.name
            try:
                raw_text = tf.read_text(encoding="utf-8", errors="replace")
            except Exception:
                continue
            title_override = (agy_meta.get(conv_id) or {}).get("title")
            parsed = parse_transcript_jsonl_text(
                raw_text,
                conv_id=conv_id,
                source_path=str(tf),
                title_override=title_override,
                source_kind="antigravity_mirror",
            )
            if parsed:
                # Prefer fuller transcript if duplicate conv_id found
                existing = threads_by_conv.get(conv_id)
                if not existing or parsed["messageCount"] > existing["messageCount"]:
                    threads_by_conv[conv_id] = parsed

        # 2. Read-only SQLite databases (bounded depth 2)
        try:
            for pattern in ("*.db", "*.sqlite", "*.sqlite3", "*/*.db", "*/*.sqlite"):
                for db_file in root.glob(pattern):
                    if db_file.is_file():
                        for item in _scan_sqlite_readonly(db_file):
                            cid = item["conversationId"]
                            if cid not in threads_by_conv:
                                threads_by_conv[cid] = item
        except Exception:
            pass

    by_project: dict[str, list[dict[str, Any]]] = {}
    proj_list = projects or []

    for thread in threads_by_conv.values():
        target_pid = _assign_project_id(thread, conv_to_ws, proj_list)
        clean_thread = {k: v for k, v in thread.items() if not k.startswith("_")}
        by_project.setdefault(target_pid, []).append(clean_thread)

    for pid in by_project:
        by_project[pid].sort(key=lambda t: t.get("updatedAt", ""), reverse=True)

    return {
        "mirroredCount": len(threads_by_conv),
        "byProject": by_project,
        "scannedRoots": scanned_roots,
        "extraRoots": cfg.get("extraRoots", []),
        "agyCliDetected": agy_available,
        "agyListedCount": len(agy_meta),
        "configProjects": config_projects,
        "lastSyncedAt": datetime.now(timezone.utc).isoformat(),
    }
