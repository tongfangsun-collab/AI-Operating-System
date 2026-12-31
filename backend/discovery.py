"""Fast, bounded-depth discovery for Mac MCP Apps and Antigravity Agent Skills (100% English OS metadata)."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

# Pure English plain-language metadata (P2 + P7)
KNOWN_SKILL_META: dict[str, dict[str, Any]] = {
    "design-principles": {
        "category": "product",
        "categoryLabel": "Strategy & Craft",
        "pixelSprite": "knight",
        "shortPurpose": "Resolve architectural & UI trade-offs using prioritized P1/P2 rules instead of vague values.",
        "artifact": "PRINCIPLES.md",
        "whenToUse": "When two product, UX, or architecture choices conflict",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
    "project-goals": {
        "category": "product",
        "categoryLabel": "Strategy & Craft",
        "pixelSprite": "trophy",
        "shortPurpose": "Measure success with Metric + Baseline + Target + Guardrail and reproducible checks.",
        "artifact": "GOALS.md",
        "whenToUse": "When kicking off a milestone or verifying subsystem impact",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
    "empirical-research": {
        "category": "product",
        "categoryLabel": "Strategy & Craft",
        "pixelSprite": "potion",
        "shortPurpose": "Turn ideas into falsifiable claims, run low-cost experiments, and issue Adopt/Adapt/Reject verdicts.",
        "artifact": "docs/research/*.md",
        "whenToUse": "Before investing in a new feature or third-party integration",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
    "x-growth-acquisition": {
        "category": "product",
        "categoryLabel": "Strategy & Craft",
        "pixelSprite": "star",
        "shortPurpose": "Turn open-source launches into high-bookmark X posts, 4-line intros, and V1-to-V2 user growth loops.",
        "artifact": "X Launch Playbook",
        "whenToUse": "When launching a project on X or growing users from zero",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
    "projectDlayout": {
        "category": "design",
        "categoryLabel": "Design & UI",
        "pixelSprite": "brush",
        "shortPurpose": "Format portfolio case studies into Muse/Framer wireframes with pill badges and numbered cards.",
        "artifact": "Portfolio Case Study",
        "whenToUse": "When structuring or updating tongfang.github.io case studies",
        "recommendedFor": ["tf-portfolio"],
    },
    "figma-design-to-code": {
        "category": "design",
        "categoryLabel": "Design & UI",
        "pixelSprite": "wizard",
        "shortPurpose": "Translate Figma frames and tokens directly into production-ready frontend code.",
        "artifact": "HTML / React / CSS",
        "whenToUse": "When implementing a Figma screen or component in code",
        "recommendedFor": ["tf-portfolio", "tf-blog"],
    },
    "figma-generate-design": {
        "category": "design",
        "categoryLabel": "Design & UI",
        "pixelSprite": "spark",
        "shortPurpose": "Push existing application layouts and components back into structured Figma frames.",
        "artifact": "Figma Frames",
        "whenToUse": "When syncing live code views back into Figma",
        "recommendedFor": ["tf-portfolio"],
    },
    "web-app-development": {
        "category": "design",
        "categoryLabel": "Design & UI",
        "pixelSprite": "console",
        "shortPurpose": "Build and restyle modern responsive web apps, landing pages, and interactive UIs.",
        "artifact": "Web App UI",
        "whenToUse": "When scaffolding or redesigning web pages and blog themes",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
    "generative_ui": {
        "category": "design",
        "categoryLabel": "Design & UI",
        "pixelSprite": "star",
        "shortPurpose": "Render rich, self-contained interactive HTML prototypes and visual widgets.",
        "artifact": "Interactive HTML",
        "whenToUse": "When rapidly prototyping interactive workflows or dashboards",
        "recommendedFor": ["tf-portfolio"],
    },
    "img2threejs": {
        "category": "visual3d",
        "categoryLabel": "3D & Motion",
        "pixelSprite": "cube",
        "shortPurpose": "Reconstruct editable procedural Three.js 3D models and exploded hardware views from a photo.",
        "artifact": "Three.js 3D Scene",
        "whenToUse": "When creating 3D product showcases or pitch deck visuals",
        "recommendedFor": ["tf-portfolio"],
    },
    "figma-3d-transforms": {
        "category": "visual3d",
        "categoryLabel": "3D & Motion",
        "pixelSprite": "gem",
        "shortPurpose": "Add perspective depth, isometric tilt, z-axis rotation, and parallax card flips.",
        "artifact": "3D CSS / Figma",
        "whenToUse": "When adding 3D depth or spatial transforms to flat UI",
        "recommendedFor": ["tf-portfolio"],
    },
    "agy-customizations": {
        "category": "engineering",
        "categoryLabel": "Engineering & Ops",
        "pixelSprite": "bot",
        "shortPurpose": "Manage Antigravity Skills, Rules, Plugins, Hooks, and MCP server configurations.",
        "artifact": "SKILL.md / mcp_config.json",
        "whenToUse": "When creating or troubleshooting Antigravity customizations",
        "recommendedFor": ["tf-blog"],
    },
    "env-setup": {
        "category": "engineering",
        "categoryLabel": "Engineering & Ops",
        "pixelSprite": "wrench",
        "shortPurpose": "Inspect dependencies, configure local environments, and verify builds and tests.",
        "artifact": "Setup Script",
        "whenToUse": "When onboarding a repo on a new Mac or cloud VM",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
    "manga-download": {
        "category": "media",
        "categoryLabel": "Content & Media",
        "pixelSprite": "scroll",
        "shortPurpose": "Fetch, organize, and archive manga chapters and comic assets for TF-personal-blog-online.",
        "artifact": "Manga Chapters / CBZ",
        "whenToUse": "When downloading or batch-organizing manga series in TF-personal-blog",
        "recommendedFor": ["tf-blog"],
    },
    "translation": {
        "category": "media",
        "categoryLabel": "Content & Media",
        "pixelSprite": "globe",
        "shortPurpose": "Translate blog posts, manga scripts, and UI copy across Japanese, Chinese, and English.",
        "artifact": "Localized Markdown",
        "whenToUse": "When translating articles or manga chapters in TF-personal-blog",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
}

CATEGORY_META = [
    {"id": "product", "label": "Strategy Agents", "subtitle": "Principles, Goals & Research", "pixelSprite": "knight", "tint": "portfolioViolet"},
    {"id": "design", "label": "Design Agents", "subtitle": "Figma, Layout & UI Craft", "pixelSprite": "wizard", "tint": "figmaRose"},
    {"id": "media", "label": "Content Agents", "subtitle": "Manga Download & Translation", "pixelSprite": "scroll", "tint": "braveGlass"},
    {"id": "visual3d", "label": "3D & Motion", "subtitle": "Three.js & Spatial Depth", "pixelSprite": "cube", "tint": "blogBlue"},
    {"id": "engineering", "label": "Ops Agents", "subtitle": "Env Setup & Customizations", "pixelSprite": "bot", "tint": "githubSlate"},
]

DESKTOP_MCP_APPS = [
    {
        "id": "brave",
        "name": "Brave",
        "fullTitle": "Brave Browser",
        "entityType": "desktop_mcp_app",
        "mode": "webview",
        "macAppMatch": "Brave Browser",
        "mcpServerKey": "brave",
        "partition": "persist:brave",
        "defaultUrl": "https://www.youtube.com",
        "icon": "brave",
        "tint": "braveGlass",
        "summary": "Live Chromium browser with persistent session + AI page context",
        "chips": ["Summarize this page", "Extract key links", "Explain this video"],
    },
    {
        "id": "figma",
        "name": "Figma",
        "fullTitle": "Vector Studio (Graphite / VectorCraft)",
        "entityType": "desktop_mcp_app",
        "mode": "webview",
        "macAppMatch": "Figma",
        "mcpServerKey": "figma",
        "partition": "persist:figma",
        "defaultUrl": "https://editor.graphite.art",
        "altUrls": [
            {"label": "Graphite (Zero-Login)", "url": "https://editor.graphite.art"},
            {"label": "VectorCraft (Illustrator OSS)", "url": "https://getartcraft.com/apps/vectorcraft"},
            {"label": "Figma Web (Account)", "url": "https://www.figma.com"},
        ],
        "icon": "figma",
        "tint": "figmaGlass",
        "summary": "Zero-login open-source Illustrator/vector studio (Graphite & VectorCraft) + Figma Web",
        "chips": ["Export vector to SVG/Tailwind", "Audit contrast vs Apple HIG", "Generate icon paths"],
    },
    {
        "id": "gdrive",
        "name": "Google Drive",
        "fullTitle": "Google Drive",
        "entityType": "desktop_mcp_app",
        "mode": "webview",
        "macAppMatch": "Google Drive",
        "mcpServerKey": "gdrive",
        "partition": "persist:gdrive",
        "defaultUrl": "https://drive.google.com",
        "icon": "drive",
        "tint": "driveGlass",
        "summary": "Account-linked cloud storage & Docs with AI summarization",
        "chips": ["Summarize this document", "Export to Markdown", "List action items"],
    },
    {
        "id": "github",
        "name": "GitHub",
        "fullTitle": "GitHub",
        "entityType": "desktop_mcp_app",
        "mode": "webview",
        "macAppMatch": "GitHub Desktop",
        "mcpServerKey": "github",
        "partition": "persist:github",
        "defaultUrl": "https://github.com/tongfangsun-collab",
        "icon": "github",
        "tint": "githubGlass",
        "summary": "Account-linked repositories, pull requests & Actions",
        "chips": ["Review open PRs", "Summarize recent commits", "Check CI status"],
    },
    {
        "id": "gsheets",
        "name": "Sheets",
        "fullTitle": "Google Sheets",
        "entityType": "desktop_mcp_app",
        "mode": "webview",
        "macAppMatch": "Google Chrome",
        "mcpServerKey": "gsheets",
        "partition": "persist:gsheets",
        "defaultUrl": "https://docs.google.com/spreadsheets",
        "icon": "sheets",
        "tint": "sheetsGlass",
        "summary": "Account-linked spreadsheets with AI formulas & data analysis",
        "chips": ["Summarize table", "Write formula", "Spot anomalies"],
    },
]


def _classify_skill(name: str, desc: str) -> tuple[str, str]:
    if name in KNOWN_SKILL_META:
        m = KNOWN_SKILL_META[name]
        return m["category"], m["categoryLabel"]
    text = f"{name} {desc}".lower()
    if any(k in text for k in ("principle", "goal", "research", "prd", "spec", "metric", "plan")):
        return "product", "Strategy & Craft"
    if any(k in text for k in ("manga", "translat", "comic", "download", "i18n", "blog", "content")):
        return "media", "Content & Media"
    if any(k in text for k in ("3d", "three", "shader", "motion", "animation", "video")):
        return "visual3d", "3D & Motion"
    if any(k in text for k in ("figma", "layout", "ui", "web", "css", "swiftui", "design", "frontend")):
        return "design", "Design & UI"
    return "engineering", "Engineering & Ops"


def _parse_skill_file(skill_md: Path, scope: str) -> dict[str, Any]:
    """Safely parse SKILL.md without crashing on malformed frontmatter (G2 guardrail)."""
    name = skill_md.parent.name
    description = ""
    raw_excerpt = ""
    try:
        content = skill_md.read_text(encoding="utf-8", errors="replace")
        raw_excerpt = content[:1600]
        match = re.match(r"^---\s*\n(.*?)\n---", content, re.S)
        if match:
            for line in match.group(1).splitlines():
                if line.startswith("name:"):
                    name = line.split(":", 1)[1].strip().strip("'\"") or name
                elif line.startswith("description:"):
                    description = line.split(":", 1)[1].strip().strip("'\"")
        if not description:
            for line in content.splitlines():
                stripped = line.strip()
                if stripped and not stripped.startswith("#") and stripped != "---":
                    description = stripped[:180]
                    break
    except Exception:
        description = "Local Antigravity agent skill"

    known = KNOWN_SKILL_META.get(name, {})
    category, category_label = _classify_skill(name, description)

    return {
        "name": name,
        "entityType": "project_agent_skill",
        "scope": scope,
        "path": str(skill_md),
        "category": category,
        "categoryLabel": category_label,
        "pixelSprite": known.get("pixelSprite", "bot"),
        "shortPurpose": known.get("shortPurpose") or (description[:110] if description else f"Specialized {name} agent skill"),
        "description": description or known.get("shortPurpose", ""),
        "artifact": known.get("artifact", "SKILL.md"),
        "whenToUse": known.get("whenToUse", "Invoke inside a project chat when relevant"),
        "recommendedFor": known.get("recommendedFor", []),
        "rawExcerpt": raw_excerpt,
    }


def discover_mcp_config() -> dict[str, Any]:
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


def discover_skills(project_workspaces: list[str] | None = None) -> list[dict[str, Any]]:
    discovered: dict[str, dict[str, Any]] = {}

    global_dirs = [
        Path.home() / ".gemini" / "skills",
        Path.home() / ".gemini" / "config" / "skills",
        Path.home() / ".gemini" / "antigravity" / "skills",
        Path.home() / ".agents" / "skills",
    ]

    for root in global_dirs:
        if not root.exists() or not root.is_dir():
            continue
        try:
            for child in root.iterdir():
                if child.is_dir():
                    skill_md = child / "SKILL.md"
                    if skill_md.exists():
                        item = _parse_skill_file(skill_md, scope="local")
                        discovered[item["name"]] = item
        except Exception:
            continue

    for ws in project_workspaces or []:
        ws_path = Path(ws).expanduser()
        for rel in (".agents/skills", ".agent/skills"):
            sdir = ws_path / rel
            if not sdir.exists() or not sdir.is_dir():
                continue
            try:
                for child in sdir.iterdir():
                    if child.is_dir():
                        skill_md = child / "SKILL.md"
                        if skill_md.exists():
                            item = _parse_skill_file(skill_md, scope="workspace")
                            discovered[item["name"]] = item
            except Exception:
                continue

    for name, meta in KNOWN_SKILL_META.items():
        if name not in discovered:
            discovered[name] = {
                "name": name,
                "entityType": "project_agent_skill",
                "scope": "catalog",
                "path": None,
                "category": meta["category"],
                "categoryLabel": meta["categoryLabel"],
                "pixelSprite": meta["pixelSprite"],
                "shortPurpose": meta["shortPurpose"],
                "description": meta["shortPurpose"],
                "artifact": meta["artifact"],
                "whenToUse": meta["whenToUse"],
                "recommendedFor": meta["recommendedFor"],
                "rawExcerpt": f"# {name}\n\n{meta['shortPurpose']}\n\nArtifact: {meta['artifact']}\nWhen to use: {meta['whenToUse']}",
            }

    order = {"product": 0, "design": 1, "visual3d": 2, "engineering": 3}
    return sorted(
        discovered.values(),
        key=lambda s: (order.get(s["category"], 9), 0 if s["scope"] in ("local", "workspace") else 1, s["name"]),
    )


def build_catalog(project_workspaces: list[str] | None = None) -> dict[str, Any]:
    mcp_cfg = discover_mcp_config()
    skills = discover_skills(project_workspaces)

    groups = []
    for cat in CATEGORY_META:
        cat_skills = [s for s in skills if s["category"] == cat["id"]]
        groups.append({
            **cat,
            "count": len(cat_skills),
            "skills": [s["name"] for s in cat_skills],
        })

    return {
        "desktopMcpApps": DESKTOP_MCP_APPS,
        "skills": skills,
        "skillGroups": groups,
        "mcpConfig": mcp_cfg,
    }
