"""Fast, bounded-depth discovery for Mac MCP Apps and Antigravity Agent Skills."""

from __future__ import annotations

import json
import re
from pathlib import Path
from typing import Any

# Curated plain-language metadata (P2: 3-second comprehension over raw SKILL.md)
KNOWN_SKILL_META: dict[str, dict[str, Any]] = {
    "design-principles": {
        "category": "product",
        "categoryLabel": "产品与决策",
        "shortPurpose": "出现架构或设计权衡冲突时，用优先级取舍规则（P1/P2…）做决定",
        "artifact": "PRINCIPLES.md",
        "whenToUse": "做产品架构、UI 交互或技术选型冲突时",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
    "project-goals": {
        "category": "product",
        "categoryLabel": "产品与决策",
        "shortPurpose": "用 Metric + Baseline + Target + Guardrail 量化衡量项目是否成功",
        "artifact": "GOALS.md",
        "whenToUse": "立项、迭代验收或评估子系统改动效果时",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
    "empirical-research": {
        "category": "product",
        "categoryLabel": "产品与决策",
        "shortPurpose": "把新想法转成可证伪声明，用最低成本实验得出 Adopt/Adapt/Reject 结论",
        "artifact": "docs/research/*.md",
        "whenToUse": "评估一个新需求或技术方案值不值得做时",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
    "projectDlayout": {
        "category": "design",
        "categoryLabel": "设计与前端",
        "shortPurpose": "把作品集案例排版为 Muse/Framer 风格（标签胶囊、双栏概览、编号卡片）",
        "artifact": "Portfolio Case Study",
        "whenToUse": "整理或改版 tongfang.github.io 作品集页面时",
        "recommendedFor": ["tf-portfolio"],
    },
    "figma-design-to-code": {
        "category": "design",
        "categoryLabel": "设计与前端",
        "shortPurpose": "把 Figma 设计稿精准还原为前端代码（调用 get_design_context 必用）",
        "artifact": "HTML / React / CSS",
        "whenToUse": "把 Figma 页面或组件直接转成代码时",
        "recommendedFor": ["tf-portfolio", "tf-blog"],
    },
    "figma-generate-design": {
        "category": "design",
        "categoryLabel": "设计与前端",
        "shortPurpose": "把现有代码页面反向生成并同步到 Figma 设计稿中",
        "artifact": "Figma Frames",
        "whenToUse": "把网页或原型推回 Figma 继续微调时",
        "recommendedFor": ["tf-portfolio"],
    },
    "web-app-development": {
        "category": "design",
        "categoryLabel": "设计与前端",
        "shortPurpose": "构建或重构现代 Web 应用、落地页与响应式界面",
        "artifact": "Web App UI",
        "whenToUse": "搭建新网页、博客主题或前端交互时",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
    "generative_ui": {
        "category": "design",
        "categoryLabel": "设计与前端",
        "shortPurpose": "生成可直接交互的富可视化 HTML 原型与动态组件",
        "artifact": "Interactive HTML",
        "whenToUse": "快速验证产品原型、图表或交互控件时",
        "recommendedFor": ["tf-portfolio"],
    },
    "img2threejs": {
        "category": "visual3d",
        "categoryLabel": "3D 与视觉",
        "shortPurpose": "从单张参考图/产品照重建可编辑 Three.js 3D 模型与爆炸图",
        "artifact": "Three.js 3D Scene",
        "whenToUse": "为作品集或 Pitch Deck 制作 3D 硬件/交互演示时",
        "recommendedFor": ["tf-portfolio"],
    },
    "figma-3d-transforms": {
        "category": "visual3d",
        "categoryLabel": "3D 与视觉",
        "shortPurpose": "为界面元素添加透视、倾斜、等距与视差 3D 景深效果",
        "artifact": "3D CSS / Figma",
        "whenToUse": "做立体卡片翻转、斜视角展示或景深效果时",
        "recommendedFor": ["tf-portfolio"],
    },
    "agy-customizations": {
        "category": "engineering",
        "categoryLabel": "工程与系统",
        "shortPurpose": "管理和编写 Antigravity 的 Skills、Rules、Plugins、Hooks 与 MCP 配置",
        "artifact": "SKILL.md / mcp_config.json",
        "whenToUse": "排查或新增 Antigravity 自定义能力时",
        "recommendedFor": ["tf-blog"],
    },
    "env-setup": {
        "category": "engineering",
        "categoryLabel": "工程与系统",
        "shortPurpose": "自动检查项目依赖、配置运行环境并验证构建与测试",
        "artifact": "Setup Script",
        "whenToUse": "在新电脑或新仓库首次跑通环境时",
        "recommendedFor": ["tf-blog", "tf-portfolio"],
    },
}

CATEGORY_META = [
    {"id": "product", "label": "产品与决策", "subtitle": "原则、目标、实证研究", "tint": "portfolioViolet"},
    {"id": "design", "label": "设计与前端", "subtitle": "Figma、作品集排版、UI 开发", "tint": "figmaRose"},
    {"id": "visual3d", "label": "3D 与视觉", "subtitle": "Three.js、3D 变换与动效", "tint": "blogBlue"},
    {"id": "engineering", "label": "工程与系统", "subtitle": "环境配置、Skills 与 MCP 管理", "tint": "githubSlate"},
]

DESKTOP_MCP_APPS = [
    {
        "id": "brave",
        "name": "Brave",
        "fullTitle": "Brave Browser",
        "entityType": "desktop_mcp_app",
        "macAppMatch": "Brave Browser",
        "mcpServerKey": "brave",
        "partition": "persist:brave",
        "defaultUrl": "https://www.youtube.com",
        "icon": "brave",
        "tint": "braveOrange",
        "summary": "电脑端浏览器：直接看 YouTube / 网页，右侧 AI 实时读取页面上下文",
        "chips": ["Summarize this page", "Extract key links", "Explain this video"],
    },
    {
        "id": "figma",
        "name": "Figma",
        "fullTitle": "Figma",
        "entityType": "desktop_mcp_app",
        "macAppMatch": "Figma",
        "mcpServerKey": "figma",
        "partition": "persist:figma",
        "defaultUrl": "https://www.figma.com",
        "icon": "figma",
        "tint": "figmaRose",
        "summary": "电脑端设计软件：登录态直连画板，配合 Figma MCP 一键转代码与查变量",
        "chips": ["Generate Tailwind CSS", "Audit against Apple HIG", "Extract design tokens"],
    },
    {
        "id": "gdrive",
        "name": "Google Drive",
        "fullTitle": "Google Drive",
        "entityType": "desktop_mcp_app",
        "macAppMatch": "Google Drive",
        "mcpServerKey": "gdrive",
        "partition": "persist:gdrive",
        "defaultUrl": "https://drive.google.com",
        "icon": "drive",
        "tint": "driveAmber",
        "summary": "云盘与文档软件：直接浏览 Docs/PDF，右侧 AI 一键总结或导成 Markdown",
        "chips": ["Summarize this document", "Export to Markdown", "List action items"],
    },
    {
        "id": "github",
        "name": "GitHub",
        "fullTitle": "GitHub",
        "entityType": "desktop_mcp_app",
        "macAppMatch": "GitHub Desktop",
        "mcpServerKey": "github",
        "partition": "persist:github",
        "defaultUrl": "https://github.com/tongfangsun-collab",
        "icon": "github",
        "tint": "githubSlate",
        "summary": "代码托管平台：直接查仓库、PR 与 Actions，右侧 AI 协助 Review",
        "chips": ["Review open PRs", "Summarize recent commits", "Check CI status"],
    },
    {
        "id": "gsheets",
        "name": "Sheets",
        "fullTitle": "Google Sheets",
        "entityType": "desktop_mcp_app",
        "macAppMatch": "Google Chrome",
        "mcpServerKey": "gsheets",
        "partition": "persist:gsheets",
        "defaultUrl": "https://docs.google.com/spreadsheets",
        "icon": "sheets",
        "tint": "driveAmber",
        "summary": "在线表格软件：直连表格数据，右侧 AI 写公式、做清洗与统计",
        "chips": ["Summarize table", "Write formula", "Find anomalies"],
    },
]


def _classify_skill(name: str, desc: str) -> tuple[str, str]:
    if name in KNOWN_SKILL_META:
        m = KNOWN_SKILL_META[name]
        return m["category"], m["categoryLabel"]
    text = f"{name} {desc}".lower()
    if any(k in text for k in ("principle", "goal", "research", "prd", "spec", "metric", "plan")):
        return "product", "产品与决策"
    if any(k in text for k in ("3d", "three", "shader", "motion", "animation", "video")):
        return "visual3d", "3D 与视觉"
    if any(k in text for k in ("figma", "layout", "ui", "web", "css", "swiftui", "design", "frontend")):
        return "design", "设计与前端"
    return "engineering", "工程与系统"


def _parse_skill_file(skill_md: Path, scope: str) -> dict[str, Any]:
    """Safely parse SKILL.md without ever crashing on malformed frontmatter (G2 guardrail)."""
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
            # Graceful fallback: first non-heading non-empty line
            for line in content.splitlines():
                stripped = line.strip()
                if stripped and not stripped.startswith("#") and stripped != "---":
                    description = stripped[:180]
                    break
    except Exception:
        description = "Local Antigravity skill"

    known = KNOWN_SKILL_META.get(name, {})
    category, category_label = _classify_skill(name, description)

    return {
        "name": name,
        "entityType": "project_agent_skill",
        "scope": scope,  # "local" | "workspace" | "catalog"
        "path": str(skill_md),
        "category": category,
        "categoryLabel": category_label,
        "shortPurpose": known.get("shortPurpose") or (description[:110] if description else f"{name} 专用 Agent 技能"),
        "description": description or known.get("shortPurpose", ""),
        "artifact": known.get("artifact", "SKILL.md"),
        "whenToUse": known.get("whenToUse", "在对应项目对话中按需触发"),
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
    """Bounded-depth discovery of user global & workspace skills (< 50ms)."""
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

    # Ensure curated core skills (including the 3 product-polish skills) are visible even on a fresh Mac
    for name, meta in KNOWN_SKILL_META.items():
        if name not in discovered:
            discovered[name] = {
                "name": name,
                "entityType": "project_agent_skill",
                "scope": "catalog",
                "path": None,
                "category": meta["category"],
                "categoryLabel": meta["categoryLabel"],
                "shortPurpose": meta["shortPurpose"],
                "description": meta["shortPurpose"],
                "artifact": meta["artifact"],
                "whenToUse": meta["whenToUse"],
                "recommendedFor": meta["recommendedFor"],
                "rawExcerpt": f"# {name}\n\n{meta['shortPurpose']}\n\n维护文档：{meta['artifact']}\n适用时机：{meta['whenToUse']}",
            }

    # Sort: local/workspace discovered first, then product -> design -> visual3d -> engineering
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
